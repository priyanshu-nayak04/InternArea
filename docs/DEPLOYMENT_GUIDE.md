# Deployment Guide — internsurf

## 1. Backend (Render / Railway / VPS)
- Root directory: `backend`
- Build command: `npm install`
- Start command: `node index.js`
- Health check path: `/health`
- Set all environment variables from `docs/ENVIRONMENT_VARIABLES.md` in the hosting provider's dashboard.
- Whitelist the hosting provider's outbound IP (or `0.0.0.0/0` if dynamic) in MongoDB Atlas Network Access.

## 2. Frontend (Vercel)
- Root directory: `internarea`
- Framework preset: Next.js
- Set `NEXT_PUBLIC_API_URL` to your deployed backend URL + `/api`.

## 3. Android (`android/`)
- Update `BASE_URL` in `ApiClient.kt` to your HTTPS backend URL.
- Add `google-services.json` from Firebase Console and build signed `.aab` in Android Studio.
