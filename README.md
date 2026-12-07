# BloggyBeek frontend

React 18 + Vite + React Router. Talks to the BloggyBeek Express/MongoDB API.

## Run it

1. Start the backend (port 4000):
   ```bash
   cd BloggyBeek
   npm install
   npm run dev
   ```
2. Start the frontend:
   ```bash
   cd bloggybeek-frontend
   npm install
   npm run dev
   ```
3. Open http://localhost:5173

If your API is not on `http://localhost:4000`, edit `.env` (`VITE_API_URL=...`).
Production build: `npm run build`, then `npm run preview`.

## Deploy
See `DEPLOY.md`. Set `VITE_API_URL` in Vercel to your API address. `vercel.json` (and `public/_redirects` for
Netlify) make deep links like `/post/123` work after a refresh.

## Features

| Area | What you get |
| --- | --- |
| Feed | Infinite scroll (plus a "Load more" button), debounced search, topic filter, Following tab |
| Reading | Markdown rendering (sanitised with DOMPurify), reading time, copy link |
| Writing | Markdown editor with toolbar and Ctrl+B / Ctrl+I, live preview, photo upload (resized in the browser), drafts |
| Social | Likes, comments, bookmarks ("Saved" tab), follow writers, profile pages with bio and photo |
| Theme | Light / dark toggle in the header, remembers your choice, follows the system by default |

Routes: `/`, `/post/:id`, `/login`, `/signup`, `/write`, `/write/:id`, `/me` (Published, Drafts, Saved), `/u/:id`.

## What is stored where

- **Backend (MongoDB):** users (bio, photo, saved stories, follows), stories, likes and comments.
  Everyone sees the same data.
- **This browser only:** drafts (private and unfinished) and your theme choice.
- Uploaded covers and photos are shrunk in the browser and sent as small JPEG data URLs.
  Later, move to Cloudinary or Multer and store a URL instead.

## Backend

This frontend expects the BloggyBeek API from `bloggybeek-backend` (JWT auth).

- Login and signup return `{ user, token }`. The token is kept in localStorage (`bb_token`) and sent as
  `Authorization: Bearer <token>`. If the API answers 401 the app logs out and shows a message.
- Stories can be edited in full (title, text, cover and topic). Only the author can edit or delete.
- Likes, comments, saved stories, follows, bio and photo are stored by the API. Coming back to the tab
  refreshes them (at most every 15 seconds).
