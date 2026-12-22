# Band of Brothers MC

API:  cd api && npm install && npm run dev   (port 4000)
Web:  cd web && npm install && npm run dev   (port 3000)

API code is organized under `api/src/routes` for HTTP endpoints and `api/src/models` for data types, storage, database setup and admin helpers. `api/src/index.ts` loads configuration and starts the server.

- Images in web/public are cropped from screenshots. Replace with originals (same file names).
- When `DATABASE_URL` is set, member/admin records, gallery metadata, categories, messages and BRM registrations are stored in PostgreSQL. On first connection, existing `api/data` records are imported into the database. Without `DATABASE_URL`, local file storage remains active.
- The primary administrator is synchronized from ADMIN_USERNAME (or ADMIN_EMAIL), ADMIN_EMAIL (optional second login) and ADMIN_PASSWORD in api/.env whenever the API starts. Edit those values and restart the API to change the primary login. Signed-in admins can add and remove other admins from the dashboard; the primary account cannot be removed. Passwords for dashboard-created accounts are stored as salted hashes.
- Admin features include member updates, gallery uploads (PNG/JPG/WebP up to 5 MB), contact message notifications and a separate BRM registration inbox. Configured Cloudinary stores uploaded gallery and member images; only their URLs and public IDs are stored in PostgreSQL.
- Before going live, set NEXT_PUBLIC_API_URL and WEB_ORIGIN, configure the admin credentials, and add rate limiting and HTTPS.

Create `api/.env` before starting the API:

```dotenv
ADMIN_USERNAME=your-admin-username
ADMIN_EMAIL=your-admin-email@example.com
ADMIN_PASSWORD=replace-with-a-unique-password
ADMIN_SESSION_SECRET=replace-with-a-long-random-secret
WEB_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://user:password@host:5432/database?sslmode=verify-full
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
RESEND_API_KEY=your-resend-api-key
EMAIL_FROM=Band of Brothers <admin@your-verified-domain.com>
PUBLIC_APP_URL=http://localhost:3000
```

Replace the PostgreSQL example with the connection string from your Postgres provider. The API creates its `bob_store` table and imports existing local data on startup.

Create a Cloudinary account, then copy the Cloud name, API key and API secret from **Console settings → API Keys** into `api/.env`. The API secret must stay server-side; do not put it in a `NEXT_PUBLIC_` variable or share it in chat. See [Cloudinary credential setup](https://cloudinary.com/documentation/developer_onboarding_faq_find_credentials) and [Node.js upload docs](https://cloudinary.com/documentation/node_image_and_video_upload).

The API will reject admin sign-ins until the admin values are set. Do not commit `api/.env`.

Admin password recovery sends a one-time link through Resend. Add a Resend API key and a sender address from a verified domain before using the forgot-password form. Reset tokens are stored hashed and expire after 30 minutes. For production, set `PUBLIC_APP_URL` to the deployed website origin.
