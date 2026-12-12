# StayFinder — Peaceful Botanical Stays

A modernized, mobile-responsive stay-booking web application designed with a serene botanical green palette, WebP-optimized imagery, backend-ready WhatsApp concierge hooks, and a 5-second timed enquiry pop-up wired for your upcoming Admin Panel.

## Folder Structure

```text
stayfinder/
├── index.html          # Main StayFinder booking application & modals
├── converter.html      # Client-side batch JPEG-to-WebP image converter tool
├── README.md           # Documentation & backend integration guide
├── assets/
│   ├── favicon.svg     # Colorful botanical StayFinder emblem
│   └── photo-placeholder.svg  # Shown when a listing photo can't load
├── css/
│   └── styles.css      # Peaceful green palette, responsive layout, floating widgets & modals
└── js/
    ├── data.js         # Curated listings (WebP URLs), room inventory, reviews & API config
    ├── calendar.js     # Interactive date-range availability calendar
    ├── services.js     # Backend-ready WhatsApp & Admin Panel Enquiry services
    └── app.js          # Search, filters, wishlist, property showcase, booking & pop-up logic
```

## Deploy (GitHub + Vercel + Redis)

1. Push the contents of this folder to a GitHub repository (`index.html` and `package.json` at the repo root).
2. In Vercel: **Add New → Project**, import the repo, framework preset **Other**, no build command. Deploy.
3. In the project, open **Storage** (or the Marketplace), add **Upstash Redis** and connect it to this project. It adds `REDIS_URL` / `KV_URL`.
4. **Settings → Environment Variables**: add `ADMIN_ID`, `ADMIN_PASSWORD` and `ADMIN_SECRET`.
5. **Redeploy** so the new variables take effect.
6. Test: submit an enquiry, then sign in at `/admin`.

## Run locally

```bash
npm install
npx vercel link
npx vercel env pull
npx vercel dev
```

Opening `index.html` directly no longer works for bookings or enquiries, because they need the API.

## API

| Route | Method | Access | Purpose |
|---|---|---|---|
| `/api/content` | GET / PUT / DELETE | public / admin / admin | Site text and stays. Save from the dashboard; DELETE restores the defaults in `js/data.js` |
| `/api/state` | GET | public | Booked dates and visitor reviews |
| `/api/reservations` | POST | public | Book a room (atomic, no double booking) |
| `/api/reviews` | POST | public | Post a review |
| `/api/inquiries/whatsapp` | POST | public | Log a WhatsApp click |
| `/api/admin/enquiries` | POST / GET | public / admin | Submit / list enquiries |
| `/api/admin/queue` | GET / DELETE | admin | All records; cancel booking, delete review |

Admin requests send `Authorization: Bearer <session token>` from `/api/admin/auth`.

## Admin dashboard

Open `/admin`. Add these in Vercel under **Settings → Environment Variables**, then redeploy:

- `ADMIN_ID`: your sign-in name
- `ADMIN_PASSWORD`: the first password (10+ characters)
- `ADMIN_SECRET`: a long random string (32+ characters), for example from `openssl rand -hex 32`

Sign-in asks for the ID and password only. `ADMIN_SECRET` stays on the server and signs the sessions. A password changed in the dashboard is stored hashed in Redis. **Forgot password:** set a new `ADMIN_PASSWORD` in Vercel and redeploy; this replaces the dashboard password. Sessions last 8 hours.

## Before launch

- Edit `js/data.js`: your WhatsApp number, social links in `index.html`, real listings, and remove the sample reviews.
- Keep room names stable: bookings are stored under the room name.
