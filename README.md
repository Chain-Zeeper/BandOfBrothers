# Band of Brothers MC Bhutan

Band of Brothers MC Bhutan is the public website and administration system for the motorcycle club. It introduces the club and its community work, shares ride and club stories, presents the Bhutan Riders Meet (BRM), and provides online BRM registration. Club administrators use a private dashboard to manage content, review submissions, and contact registrants.

## What the project does

### Public website

- **Home (`/`)**: club introduction, highlights, latest published stories, and contact form.
- **About (`/about`)**: club story, values, leadership, and chapter information.
- **Charity & community (`/charity`)**: community and service activities.
- **Gallery (`/gallery`)**: photographs grouped by category.
- **Stories (`/stories`)**: published ride reports, community news, and club posts. Each story has its own page at `/stories/{slug}`.
- **Register for BRM (`/register`)**: event information, countdown, and registration form. The API rejects submissions using an email address or phone number that is already registered.
- **Join the club (`/join`)**: membership information and an application form with blood group and optional profile photo. Email addresses and phone numbers already used by an application or member are rejected.
- **Contact**: visitors can send the club a message from the home page.

### Admin dashboard

Sign in at `/admin`. Admin pages require an authenticated session.

- **Overview**: counts for unread and total contact messages, unread and total BRM registrations, pending join requests, and member profiles.
- **BRM registrations**: review submitted rider and event details.
- **Join requests**: review pending applications and accept or reject them. Decided applications are removed from the request list; accepted applicants move to the private club member roster, where admins can delete them and retry a failed welcome email.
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
- With `DATABASE_URL`, the API creates a `bob_store` table and stores collections there. It also creates a table for password reset tokens.
- At startup, the app imports matching local `web/data` collections into an empty database when those files exist. A production deployment does not include ignored local data files, so move existing records to the production database before launch.
- Uploaded images are stored in Cloudinary. The database stores their URLs and Cloudinary public IDs so admins can replace or remove uploads.

Admin login uses a signed, HTTP-only cookie. The primary account is seeded from environment settings on first setup; account passwords are then stored as salted hashes in PostgreSQL. Password recovery, announcements, and membership emails use the Brevo transactional email API.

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

# Needed for password recovery, Announcements, and membership emails.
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

The API sends password recovery emails, announcements, and membership emails through [Brevo's transactional email API](https://developers.brevo.com/docs/send-a-transactional-email). Configure `BREVO_API_KEY` and an authorized sender in `EMAIL_FROM`. If either is missing, the API returns a configuration error instead of sending. Authenticate the sender domain in Brevo before using email features in production.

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

Admin routes are under `/api/admin` and require the admin session, except login and password reset. They cover the dashboard summary, contact messages, BRM registrations, join requests and club members, leadership profiles, gallery, stories, announcements, account/profile management, and member image uploads.

## Project structure

```text
web/
  app/                     Public/admin pages and same-origin API route entry point
  components/              Navigation, forms, gallery, stories, and admin UI
  lib/server/api/          API endpoint implementation and data access
  public/                  Static images and other public assets
  data/                    Static content and ignored local JSON records
```
