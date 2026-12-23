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

The repository contains two separate Node.js applications:

```text
web/  Next.js 15 website and admin interface
api/  Express 5 API, admin authentication, and data access
```

The browser uses the Express API for form submissions and admin actions. The Next.js server also requests public story data when rendering the Stories and homepage sections. The API allows credentialed requests from the origin configured in `WEB_ORIGIN`.

The API can store records in either local files or PostgreSQL:

- Without `DATABASE_URL`, data is kept under `api/data` for local development.
- With `DATABASE_URL`, the API creates a `bob_store` table and stores collections there. It also creates a table for password reset tokens.
- At startup, the API imports local `api/data` collections into an empty database when those files exist. That is useful for local migration, but a production deployment will not automatically have ignored local data files. Export and migrate existing records deliberately before launch.
- Uploaded images are stored in Cloudinary. The database stores their URLs and Cloudinary public IDs so admins can replace or remove uploads.

Admin login uses a signed, HTTP-only cookie. The primary admin credentials are read from the API environment at startup. Additional admin passwords are stored as salted hashes. Password recovery, announcements, and membership emails use the Brevo transactional email API.

## Requirements

- Node.js 20 or later (Node.js 22 LTS is a good choice)
- npm
- Optional for local development: PostgreSQL, Cloudinary, and Brevo accounts

## Run locally

Install and start each app in a separate terminal from the repository root.

### API

```powershell
cd api
npm install
npm run dev
```

The API listens on port `4000` by default.

Create `api/.env` for the API settings. Do not commit this file or share its secret values.

```dotenv
PORT=4000
WEB_ORIGIN=http://localhost:3000
ADMIN_USERNAME=your-admin-username
ADMIN_EMAIL=your-admin-email@example.com
ADMIN_PASSWORD=replace-with-a-unique-password
ADMIN_SESSION_SECRET=replace-with-a-long-random-secret

# Optional: when omitted, local JSON files are used.
DATABASE_URL=postgresql://username:password@host:5432/database

# Needed for image uploads.
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Needed for password recovery, Announcements, and membership emails.
BREVO_API_KEY=your-brevo-api-key
EMAIL_FROM=Band of Brothers <admin@your-verified-domain.com>
PUBLIC_APP_URL=http://localhost:3000
```

Use the database connection string supplied by your PostgreSQL provider. The API reads `api/.env` when it starts; restart it after changing values. `EMAIL_FROM` must use a sender address configured in Brevo. Keep Cloudinary and Brevo secrets on the API only.

### Website

In a second terminal:

```powershell
cd web
npm install
npm run dev
```

The website runs at `http://localhost:3000`. Create `web/.env.local` with the API URL:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Restart the website after changing this value.

## Useful commands

Run these from the relevant `api` or `web` directory:

| Application | Command | Purpose |
| --- | --- | --- |
| API | `npm run dev` | Start the API with file watching |
| API | `npm run build` | Compile TypeScript to `api/dist` |
| API | `npm start` | Start the compiled API |
| Website | `npm run dev` | Start the Next.js development server |
| Website | `npm run build` | Create a production build |
| Website | `npm start` | Start the production website server |

## Email configuration

The API sends password recovery emails, announcements, and membership emails through [Brevo's transactional email API](https://developers.brevo.com/docs/send-a-transactional-email). Configure `BREVO_API_KEY` and an authorized sender in `EMAIL_FROM`. If either is missing, the API returns a configuration error instead of sending. Authenticate the sender domain in Brevo before using email features in production.

## Deployment notes

The frontend can be deployed to Vercel and the API plus PostgreSQL database to Render:

1. In Vercel, import the repository, set the project root directory to `web`, and deploy once. The first deployment can omit `NEXT_PUBLIC_API_URL`; API-backed features will work after the next deployment.
2. In Render, create a Blueprint from the same repository using the root `render.yaml`. Provide the prompted admin, Cloudinary, Brevo, `WEB_ORIGIN`, and `PUBLIC_APP_URL` values. Set both URL values to the Vercel site's exact HTTPS origin.
3. Add `NEXT_PUBLIC_API_URL` in Vercel with the Render API's HTTPS URL, then redeploy the Vercel project.

The Render Blueprint currently uses the free API and database plans. The API can sleep when idle, and the free PostgreSQL database expires after 30 days. Upgrade the database before then to retain registrations, messages, and admin data. Upgrade the API service for always-on availability.

Set these production values in the hosting provider’s secret/environment settings:

- Website: `NEXT_PUBLIC_API_URL` set to the deployed API origin. This public value is included in the built website.
- API: `WEB_ORIGIN` set to the exact deployed website origin.
- API: `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and a long random `ADMIN_SESSION_SECRET`.
- API: Cloudinary variables for image uploads.
- API: `BREVO_API_KEY`, `EMAIL_FROM`, and `PUBLIC_APP_URL` for email delivery and reset links.
- API: set `NODE_ENV=production` so the admin cookie is marked secure.

Keep the website and API on HTTPS. After deployment, check that sign-in, forms, image uploads, email delivery, and database persistence work from the public URLs. Back up and migrate any existing local records before switching traffic; local development data is not automatically transferred to a new host.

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
api/
  src/index.ts             API startup, CORS, JSON parsing, and configuration
  src/routes/api.ts        Public and admin HTTP endpoints
  src/models/store.ts      Data types, storage, database setup, and admin helpers
  data/                    Local data files (ignored by Git)
web/
  app/                     Public pages and admin route pages
  components/              Navigation, forms, gallery, stories, and admin UI
  public/                  Static images and other public assets
  data/                    Static website content such as gallery items
```
