# Database Documentation — internsurf

MongoDB Atlas via Mongoose (`backend/Model/`):

- `UserProfile`: `uid` (unique), `email`, `username` (unique sparse), `passwordHash`, `mustChangePassword`, `preferredLanguage`, `friends`, `subscription`, `trustedDevices`.
- `AdminUser`: `name`, `email` (unique), `username` (unique), `phone`, `department`, `passwordHash`, `role`.
- `Company`: `ownerUid`, `name`, `officialEmail`, `verificationStatus`, `recruiters`.
- `Course` & `CourseEnrollment`: `companyId`, `syllabus`, `isPaid`, `price`, `completedLessonIds`, `progressPercent`, `certificateId`.
- `Internship`, `Job`, `Application`: Core listings and quota-enforced applications.
- `Post`, `FriendRequest`, `Notification`: Community posts, friend graph, and notifications.
- `OtpRecord`, `PasswordResetHistory`, `LoginHistory`, `LanguageHistory`: Security & audit logs.
- `PaymentTransaction`: `type` (`subscription | resume | course`), `razorpayOrderId` (unique), `razorpayPaymentId`, `status`, `invoiceNumber`.
- `Resume`, `MockInterview`, `SkillAssessment`, `AssessmentResult`, `Message`, `InterviewSchedule`, `CareerGoal`.
