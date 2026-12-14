# SkillFlex

An educational video and Reels platform built with **Next.js**, **Express.js**, **MongoDB (Mongoose)**, and the **YouTube Data API v3**.

---

## Completed Features

### Backend (`server/`)
- **Express.js API Server** (`port 5000`) with `helmet`, `cors`, and centralized error handling.
- **MongoDB & Mongoose Schemas:**
  - `User` (roles: `student`, `instructor`, `admin`, `allowedCategories`, `accessExpiresAt`, `watchHistory`)
  - `Channel` (YouTube channel ID, name, category, `uploadsPlaylistId`, `lastSyncedAt`)
  - `VideoCache` (cached YouTube metadata: title, description, thumbnail, category, tags, `isShort`, duration, views, likes)
  - `RevokedToken` (TTL-indexed JWT revocation on logout)
  - `Log` (YouTube sync status logs)
- **JWT & Role-Based Auth (`/api/v1/auth`):**
  - `POST /register`, `POST /login`, `POST /logout` (revokes token), `GET /me`
- **Video & Watch History (`/api/v1/videos`):**
  - `GET /` (filter by `category`, `All`, `isShort`, `search`), `GET /:id`, `POST /history`
- **YouTube Data API v3 Sync & Cache Management (`/api/v1/youtube`):**
  - 6-hour scheduled sync via `node-cron` (`youtubeCron.js`)
  - `GET /channels`, `POST /channels`, `DELETE /channels/:id` (also removes cached videos for that channel)
  - `POST /sync` (manual sync trigger)
  - `GET /cache/channels` (list cached channels with video counts)
  - `DELETE /cache` (clear all cached videos, or `?channelId=...` for a specific channel)

### Frontend (`client/`)
- **Next.js (Pages Router) + Tailwind CSS + React Query** dark-mode UI:
  - **Header (`components/Header.js`):** Logo, global search bar, **Reels** quick-jump button, and user/admin navigation (clicking an `admin` user's name navigates to `/dashboard`).
  - **Home (`pages/index.js`):** Category filter pills (`All`, `Motivational`, `Gov Job`, `Tech Stack`), horizontal 16:9 video carousels, and dedicated **Reels** section (`#reels-section`).
  - **Custom YouTube IFrame Player (`components/YouTubePlayerModal.js`):** Play/pause, mute/unmute, fullscreen controls, and automatic watch history recording.
  - **Auth Modal (`components/AuthModal.js`):** Sign In, Register, and Sign Out.
  - **Admin Dashboard (`pages/dashboard.js`):** Add/remove YouTube channels, trigger manual sync, **Clear All Cache**, and per-channel **Clear Cache** under **Cached Channels**.

---

## Project Structure

```text
eduloop/
├── .gitignore
├── README.md
├── client/                  # Next.js frontend
│   ├── components/          # Header, VideoCard, ReelCard, YouTubePlayerModal, AuthModal
│   ├── pages/               # index.js, dashboard.js, _app.js
│   ├── styles/              # globals.css
│   └── utils/               # api.js (Axios instance)
└── server/                  # Express.js backend
    ├── index.js             # Entry point & cron startup
    ├── app.js               # Express app & routes
    ├── .env.example         # Environment template
    └── src/
        ├── config/          # db.js
        ├── controllers/     # authController.js, videoController.js, youtubeController.js
        ├── middlewares/     # authMiddleware.js, errorMiddleware.js
        ├── models/          # User.js, Channel.js, VideoCache.js, RevokedToken.js, Log.js
        ├── routes/          # authRoutes.js, videoRoutes.js, youtubeRoutes.js
        └── utils/           # youtubeCron.js
```

---

## Setup & Run Locally

1. **Configure Backend Environment:**
   Copy `server/.env.example` to `server/.env` and set `MONGO_URI`, `JWT_SECRET`, and `YOUTUBE_API_KEY`.
2. **Start Backend:**
   ```bash
   cd server
   npm install
   npm run dev
   ```
3. **Start Frontend:**
   ```bash
   cd client
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000`.
