# Environment Variables — internsurf

## Backend (`backend/.env`)
- `DATABASE_URL` — MongoDB Atlas connection string
- `JWT_SECRET` — Secret key for signing user and admin JWTs
- `ADMIN_USER` / `ADMIN_PASS` — Optional fallback admin credentials
- `FRONTEND_URL` — Allowed CORS origin (e.g. `https://your-frontend.vercel.app`)
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — Razorpay credentials
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS` — SMTP credentials for OTP & invoice emails
- `GEMINI_API_KEY` or `OPENAI_API_KEY` — LLM API key for AI Mock Interviews & Career Assistant

## Frontend (`internarea/.env.local`)
- `NEXT_PUBLIC_API_URL` — Backend API base URL (e.g. `https://your-backend.onrender.com/api`)
