# Band of Brothers MC Bhutan

Band of Brothers MC Bhutan is the public website and administration system for the motorcycle club. It introduces the club and its community work, shares ride and club stories, presents the Bhutan Riders Meet (BRM), and provides online BRM registration. Club administrators use a private dashboard to manage content, review submissions, and contact registrants.

## What the project does

### Public website

- **Home (`/`)**: club introduction, highlights, latest published stories, contact form, and the interactive features below.
- **About (`/about`)**: club story, values, leadership, and chapter information.
- **Charity & community (`/charity`)**: community and service activities.
- **Gallery (`/gallery`)**: photographs grouped by category, with a full-screen photo viewer.
- **Stories (`/stories`)**: published ride reports, community news, and club posts. Each story has its own page at `/stories/{slug}`.
- **Register for BRM (`/register`)**: event information, countdown, and registration form. The API rejects submissions using an email address or phone number that is already registered. After registering, the rider gets a confirmation email. The page changes by itself as described under [BRM dates](#brm-dates).
- **Join the club (`/join`)**: membership information and an application form with blood group and optional profile photo. Email addresses and phone numbers already used by an application or member are rejected.
- **Contact**: visitors can send the club a message from the home page.

### Interactive features

- **Mountain ride game** on the home page: tap or press space to jump obstacles. The best score is saved only in the player's browser (`localStorage`), not in the database.
- **Rev gauge** in the home page banner: press and hold to rev the engine.
- **Motion**: scroll reveals, counting club numbers, a moving strip of club phrases and places, and a small motorcycle in the header that shows how far down the page the visitor is.
- **Chapter map** on the About page and a **live countdown** on the BRM page.

### Admin dashboard

Sign in at `/admin`. Admin pages require an authenticated session.

- **Overview**: counts for unread and total contact messages, unread and total BRM registrations, pending join requests, and member profiles.
- **BRM registrations**: review rider and event details, delete a registration after confirming, and download the full rider list as a CSV file for Excel or Google Sheets.
- **Join requests**: review pending applications and accept or reject them. Rejecting asks for confirmation, then permanently deletes the application and its photo; no email is sent. Decided applications are removed from the request list; accepted applicants move to the private club member roster, where admins can delete them and retry a failed welcome email.
- **Messages**: read, star as important, paginate, and delete contact form messages with confirmation.
- **Members**: manage the leadership profiles shown publicly and review the private roster of accepted club members. Private member emails are removed from the public leadership API response.
- **Gallery**: add, update, hide, or remove gallery posts and manage categories.
- **Stories**: write, edit, publish, save drafts, and delete posts.
- **Announcements**: send an individual email to BRM registrants, leadership profiles with a saved email, accepted club members, or both audiences. Duplicate addresses are sent once. Sending requires the Brevo configuration below.
- **Profile and account access**: update admin profiles and passwords; the primary admin can manage additional admin accounts.

Membership applications and accepted club members are stored separately from public leadership profiles. The public application form requires Brevo email configuration for acceptance notifications.

## How it works

The repository contains one deployable Next.js application. Its API runs as Next.js Node.js route handlers on the same origin as the website:

```text
web/  Next.js 15 website, API routes, admin interface, and server-side data access
```

The browser uses same-origin `/api/...` routes for form submissions and admin actions. Server-rendered story pages read from the same data layer directly. Admin session cookies are issued by the website origin.

The API can store records in either local files or PostgreSQL:

- Without `DATABASE_URL`, data is kept under `web/data` for local development. Vercel deployments must configure PostgreSQL because serverless local files are not persistent.
- With `DATABASE_URL`, the API creates a `bob_store` table and stores collections there. It also creates `admin_password_resets` for password reset tokens and `rate_limits` for the counters described under [Security](#security).
- At startup, the app imports matching local `web/data` collections into an empty database when those files exist. A production deployment does not include ignored local data files, so move existing records to the production database before launch.
- Uploaded images are stored in Cloudinary. The database stores their URLs and Cloudinary public IDs so admins can replace or remove uploads.

Admin login uses a signed, HTTP-only cookie. The primary account is seeded from environment settings on first setup; account passwords are then stored as salted hashes in PostgreSQL. Password recovery, announcements, membership emails, and BRM confirmations use the Brevo transactional email API.

## BRM dates

The dates are set in `web/lib/brm.ts`, in Bhutan time. The site follows them without a new deployment:

| When | What happens |
| --- | --- |
| Until the end of 14 February 2027 | Registration is open and the countdown runs |
| 15-20 February | Registration is closed; the countdown continues |
| 21-23 February | The countdown is replaced by "The ride is on!" |
| From 24 February | A thank-you message with a link to the gallery |

After closing, the form is replaced by the club's WhatsApp link and the API refuses new registrations with `403`. For the next event, update `web/lib/brm.ts` and the event details in `web/app/register/page.tsx`, `web/app/page.tsx`, the registration form, and the confirmation email.

## Security

### Rate limits

| Action | Limit | When exceeded |
| --- | --- | --- |
| Admin login | 10 attempts per visitor and 30 per account, every 15 minutes | `429` until the window ends |
| Password reset request | 5 per visitor every 15 minutes | `429` until the window ends |
| Password reset email | 5 per admin account every hour | No email is sent; the reply does not change |
| BRM registration | 30 per visitor every hour | `429` until the window ends |
| Contact message | 10 per visitor every hour | `429` until the window ends |
| Join request | 10 per visitor every hour | `429` until the window ends |
| BRM confirmation email | 200 in total every 24 hours | The registration is saved without an email |

- A successful login clears that visitor's and account's login counters.
- Only valid form submissions count, so typing mistakes do not use up the limit.
- A visitor is identified by IP address. IPv6 addresses in the same /64 network count as one visitor, and people sharing one connection can share a limit.
- Counters are kept in PostgreSQL, so they survive restarts and apply across server instances. Without `DATABASE_URL` they are kept in memory. Keys are hashed, so IP addresses are not stored.
- Vercel sets the visitor's IP address itself. On another host, make sure its proxy replaces any `X-Forwarded-For` header sent by the visitor, or the per-visitor limits can be bypassed.

The helpers are in `web/lib/server/api/rateLimit.ts`. The limits are set where they are used, in `web/lib/server/api/routes.ts`.

### Other protections

- **Spam trap**: public forms contain a hidden field that people cannot see. Submissions that fill it in are refused.
- **Security headers**: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Cross-Origin-Opener-Policy` are set in `web/next.config.ts`.
- **Login cookie**: HTTP-only and `SameSite=Strict`. In production it is also `Secure`, so admin login needs HTTPS or `localhost`. It does not work over a plain `http://` network address, such as when testing from a phone.
- **Rider list download**: values that could run as spreadsheet formulas are made safe. The file contains CID numbers, emergency contacts, and blood groups, so store it privately and delete it when it is no longer needed.

## Performance

- Uploaded photos are requested from Cloudinary in a compressed format at a suitable size (`web/lib/images.ts`). The site's own photos use AVIF or WebP.
- Main page images load first, and most images further down load as the visitor scrolls.
- Gallery uploads are rendered on the server, so the page does not jump when they arrive.

Measure with Lighthouse on a production build (`npm run build`, then `npm run start`) in an incognito window. Development mode and browser extensions lower the score.

## Requirements

- Node.js 20 or later (Node.js 22 LTS is a good choice)
- npm
- Optional for local development: PostgreSQL, Cloudinary, and Brevo accounts

## Run locally

Install and start the Next.js app from the repository root:

```powershell
cd web
npm install
npm run dev
```

Create `web/.env.local` for local settings. Do not commit this file or share its secret values.

```dotenv
ADMIN_USERNAME=your-admin-username
ADMIN_EMAIL=your-admin-email@example.com
ADMIN_PASSWORD=replace-with-a-unique-password
ADMIN_SESSION_SECRET=replace-with-a-long-random-secret

# Optional locally; omit to use local JSON files. Required in production.
# DATABASE_URL=postgresql://username:password@host:5432/database

# Needed for image uploads.
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Needed for password recovery, Announcements, membership emails, and BRM confirmations.
BREVO_API_KEY=your-brevo-api-key
EMAIL_FROM=Band of Brothers <admin@your-verified-domain.com>
PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Use the database connection string supplied by your PostgreSQL provider. Restart Next.js after changing values. `EMAIL_FROM` must use a sender address configured in Brevo. Keep Cloudinary and Brevo secrets server-side in `web/.env.local` and Vercel environment settings.

## Useful commands

Run these from `web/`:

| Application | Command | Purpose |
| --- | --- | --- |
| Next.js app | `npm run dev` | Start the website and API locally |
| Next.js app | `npm run build` | Create a production build |
| Next.js app | `npm run start` | Start the production website and API |

## Email configuration

The API sends password recovery emails, announcements, membership emails, and BRM confirmations through [Brevo's transactional email API](https://developers.brevo.com/docs/send-a-transactional-email). Configure `BREVO_API_KEY` and an authorized sender in `EMAIL_FROM`. If either is missing, password recovery and announcements return a configuration error instead of sending. Authenticate the sender domain in Brevo before using email features in production.

**BRM confirmation** is sent straight after registration. It lists the motorcycle, T-shirt size, and meal choice, and gives the club's WhatsApp link for questions. It never includes the CID number, emergency contact, or blood group. If sending fails, the registration is still saved.

**If emails are not sent**, check whether Brevo is blocking the server's IP address. Home connections and Vercel can change addresses, so blocking for API keys may need to be turned off in Brevo under **Settings > Security > Authorized IPs**. With blocking off, the API key works from anywhere, so keep it secret.

## Deployment notes

Deploy the single Next.js app to Vercel:

1. Import the GitHub repository in Vercel and set the project root directory to `web`.
2. Set `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `PUBLIC_APP_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `BREVO_API_KEY`, and `EMAIL_FROM` in Vercel's environment settings. Set `PUBLIC_APP_URL` to the production website URL so password reset links point to the live site.
3. Optionally set `NEXT_PUBLIC_SITE_URL` to the production HTTPS website URL. Vercel's deployment URL is used when this is omitted.
4. Deploy. Website pages and `/api/...` endpoints are part of the same Vercel project. PostgreSQL remains a separate managed database.

Set `DATABASE_URL` to your PostgreSQL connection string and use the provider's SSL/pooled connection settings recommended for serverless apps. Do not rely on local JSON files for production data. Migrate existing local records into PostgreSQL before switching traffic. After deployment, check sign-in, forms, image uploads, email delivery, and database persistence.

## Main API routes

Public routes include:

- `POST /api/contact`
- `POST /api/join-requests`
- `POST /api/brm-registration`
- `GET /api/public/members`
- `GET /api/public/gallery` and `GET /api/public/categories`
- `GET /api/public/stories` and `GET /api/public/stories/:slug`

Admin routes are under `/api/admin` and require the admin session, except login and password reset. They cover the dashboard summary, contact messages, BRM registrations (including `DELETE /api/admin/brm-registrations/:id`), join requests and club members, leadership profiles, gallery, stories, announcements, account/profile management, and member image uploads.

## Project structure

```text
web/
  app/                     Public/admin pages and same-origin API route entry point
  components/              Navigation, forms, gallery, stories, and admin UI
  lib/                     Image sizing and rider list CSV helpers
  lib/server/api/          API endpoints, data access, and rate limits
  public/                  Static images and other public assets
  data/                    Static content and ignored local JSON records
```
