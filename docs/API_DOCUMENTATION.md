# API Documentation — internsurf

Base URL: `/api` (local: `http://localhost:5000/api`)

- **Health:** `GET /health`
- **Auth & Profile:** `POST /auth/sync`, `POST /auth/local-login`, `POST /auth/verify-login-otp`, `POST /auth/change-password`, `GET /auth/login-history/:uid`, `POST /auth/revoke-session`
- **Admin:** `POST /admin/adminlogin`, `POST /admin/register` (admin-only after bootstrap), `GET /admin-dashboard/analytics`, `GET /admin-dashboard/users`, `GET /admin-dashboard/transactions`, `DELETE /admin-dashboard/posts/:id`
- **Companies:** `POST /companies/register`, `GET /companies/mine/:ownerUid`, `GET /companies`, `PUT /companies/:id/verify` (admin-only), `POST /companies/:id/listings`, `GET /companies/:id/analytics`
- **Courses:** `GET /courses`, `GET /courses/:id`, `POST /courses/:id/enroll`, `GET /courses/student/:uid/dashboard`, `POST /courses/:courseId/lessons/:lessonId/complete`
- **Internships & Jobs:** `GET /internship`, `POST /internship` (admin), `GET /job`, `POST /job` (admin), `POST /application`
- **Community:** `GET /community/feed`, `POST /community/posts`, `PUT /community/posts/:id`, `DELETE /community/posts/:id`, `POST /community/posts/:id/like|comment|share|save|report`, `POST /community/friends/request|respond`
- **Subscriptions & Resume:** `GET /subscription/plans`, `GET /subscription/status/:uid`, `POST /subscription/create-order`, `POST /subscription/verify-payment`, `GET /resume/:uid`, `POST /resume/send-otp`, `POST /resume/verify-otp`, `POST /resume/create-order`, `POST /resume/generate`
- **Mock Interviews, Assessments, Career & Chat:** `/mock-interviews/*`, `/assessments/*`, `/recommendations/:uid`, `/career/*`, `/chat/*`, `/language/*`, `/forgot-password/*`
