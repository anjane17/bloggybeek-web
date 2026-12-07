# Deploying BloggyBeek (free tier)

| Part | Where | Why |
| --- | --- | --- |
| Database | MongoDB Atlas (M0 free) | Hosted MongoDB, 512 MB |
| API | Render (free web service) | Runs the Express server |
| Website | Vercel (free) | Serves the React build, global CDN |

Do the steps **in this order**: Atlas, then GitHub, then Render, then Vercel, then one small fix-up
(telling the API the website's address). Total time: about 30 minutes.

---

## 1. MongoDB Atlas (database)

1. Sign up at https://cloud.mongodb.com and create a project.
2. **Create a cluster**: choose **M0 (Free)**, provider **AWS**, region **Singapore (ap-southeast-1)**
   (same area as the Render region below, so requests are fast).
3. **Database Access** > Add New Database User > password authentication. Pick a username, click
   *Autogenerate Secure Password* and **copy it**. Role: *Read and write to any database*.
4. **Network Access** > Add IP Address > **Allow access from anywhere** (`0.0.0.0/0`).
   Render's free plan has no fixed IP, so this is required. The password and JWT still protect the data.
5. **Database** > Connect > Drivers > copy the string. It looks like
   `mongodb+srv://USER:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority`.
6. Build your final `MONGO_URI`: replace `<password>` with the real password and add the database name
   before the `?`:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.abcde.mongodb.net/BlogApp?retryWrites=true&w=majority
   ```
   If the password has characters like `@ : / ? #`, URL-encode them (`@` becomes `%40`), or generate a
   password with only letters and numbers.

> Never put this string in the code or in a GitHub repo. It only goes into Render's settings.

## 2. Put the code on GitHub

Make **two new repositories** on GitHub (for example `bloggybeek-api` and `bloggybeek-web`), both empty.
Don't reuse the old `BloggyBeek` repo: its history contains an old database password.

In the backend folder (Command Prompt):
```
cd bloggybeek-backend
git init
git add .
git status
```
Check that `.env` is **not** in the list (it is ignored on purpose). Then:
```
git commit -m "BloggyBeek API"
git branch -M main
git remote add origin https://github.com/YOUR_NAME/bloggybeek-api.git
git push -u origin main
```
Repeat in `bloggybeek-frontend` with the `bloggybeek-web` repo.

## 3. Render (API)

1. https://render.com > sign in with GitHub > **New > Blueprint** > pick `bloggybeek-api`.
   Render reads `render.yaml` and fills in everything. (Manual alternative: New > Web Service, runtime
   Node, build `npm install`, start `npm start`, health check path `/api/health`, region Singapore, Free.)
2. When asked for the two secret values:
   - `MONGO_URI`: the string from step 1.6
   - `CLIENT_URL`: type `http://localhost:5173` for now (you will change it in step 5)
   `JWT_SECRET` is generated for you.
3. Deploy. When it says *Live*, open `https://YOUR-SERVICE.onrender.com/api/health`.
   You should see `{"ok":true}`. Copy this base address, you need it next.

## 4. Vercel (website)

1. https://vercel.com > sign in with GitHub > **Add New > Project** > import `bloggybeek-web`.
2. Framework preset: **Vite** (detected automatically). Build command `npm run build`, output `dist`.
3. **Environment Variables**: name `VITE_API_URL`, value your Render address, for example
   `https://bloggybeek-api.onrender.com` (**no trailing slash**).
4. Deploy. You get an address like `https://bloggybeek-web.vercel.app`.

## 5. Tell the API which website may call it (CORS)

Render > your service > **Environment** > edit `CLIENT_URL` to your Vercel address, no trailing slash:
```
https://bloggybeek-web.vercel.app
```
For several addresses (for example a custom domain too) separate them with commas. Save; Render restarts.

## 6. Check it works

1. Open your Vercel address. The first load can take **up to a minute** (the free API was asleep); the page
   says so while it waits.
2. Sign up, publish a story with a photo, like it, comment, open it in a private window as a second user.
3. Refresh the page: everything should still be there.

---

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| Site says "Can't reach the server" | `VITE_API_URL` is wrong or missing. Fix it in Vercel > Settings > Environment Variables, then **Redeploy** (Vite bakes it in at build time). |
| Browser console: "blocked by CORS policy" | `CLIENT_URL` on Render doesn't match the site address exactly (check `https`, no trailing slash, no typo). |
| Render logs: "Could not connect to MongoDB" | Atlas Network Access is missing `0.0.0.0/0`, or the password in `MONGO_URI` is wrong or not URL-encoded. |
| Render logs: "Missing MONGO_URI or JWT_SECRET" | The variables aren't set in Render > Environment. |
| Everything is slow after a quiet period | Free Render sleeps after 15 minutes idle. See "Keeping it awake" below. |
| Logged out unexpectedly | The token lasts 7 days (`JWT_EXPIRES_IN`). Changing `JWT_SECRET` logs everyone out. |
| Page not found when refreshing `/post/...` | `vercel.json` is missing from the frontend repo (it makes every path load the app). |

## Keeping it awake (optional)

Free Render services sleep after 15 minutes without traffic and need 30 to 60 seconds to wake up.
A free monitor such as https://uptimerobot.com can request `https://YOUR-SERVICE.onrender.com/api/health`
every 5 minutes so the first visitor doesn't wait. (Render's free plan has a monthly hour limit; one
always-on service fits within it.) Upgrading to a paid Render plan removes the sleep entirely.

## Updating later

Push to `main` on GitHub: Render and Vercel redeploy automatically. Backend changes need no frontend
rebuild, unless an API address changed.

## Limits to know about

- **Atlas M0 is 512 MB.** Photos are stored inside the database (about 55 KB each), so that is thousands
  of stories, but not unlimited. For more, store images on Cloudinary and keep only the link.
- **Drafts live in the visitor's browser** (not on the server).
- **Secrets:** `JWT_SECRET` and `MONGO_URI` exist only in Render. If either ever leaks, rotate it
  (new Atlas password, new secret) and update Render.
- **Custom domain:** add it in Vercel > Domains, then add it to `CLIENT_URL` on Render too.
