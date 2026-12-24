module.exports = {
  APP_NAME: "internsurf",

  // 1. Social Community Limits
  POSTING_LIMITS: {
    ZERO_FRIENDS: 0,
    ONE_FRIEND: 1,
    TWO_TO_FIVE_FRIENDS: 2,
    SIX_TO_TEN_FRIENDS: 5,
    MORE_THAN_TEN_FRIENDS: Infinity,
  },
  POST_EDIT_DELETE_WINDOW_MINUTES: Number(process.env.POST_EDIT_DELETE_WINDOW_MINUTES || 30),
  SPAM_MAX_POSTS_PER_MINUTE: 3,

  // 2. OTP & Password Reset
  OTP_EXPIRY_MINUTES: Number(process.env.OTP_EXPIRY_MINUTES || 10),
  OTP_MAX_ATTEMPTS: Number(process.env.OTP_MAX_ATTEMPTS || 5),
  OTP_RESEND_LIMIT: Number(process.env.OTP_RESEND_LIMIT || 3),
  PASSWORD_RESET_COOLDOWN_HOURS: Number(process.env.PASSWORD_RESET_COOLDOWN_HOURS || 24),
  TEMP_PASSWORD_LENGTH: 12,

  // 3. Subscription Plans (INR)
  SUBSCRIPTION_PLANS: {
    free: {
      id: "free",
      name: "Free",
      price: 0,
      monthlyApplications: 1,
      features: ["1 internship application/month", "Basic profile", "Community access"],
    },
    bronze: {
      id: "bronze",
      name: "Bronze",
      price: 100,
      monthlyApplications: 3,
      features: ["3 internship applications/month", "Priority listing", "Email alerts"],
    },
    silver: {
      id: "silver",
      name: "Silver",
      price: 300,
      monthlyApplications: 5,
      features: ["5 internship applications/month", "Premium Resume Builder access", "Application tracking"],
    },
    gold: {
      id: "gold",
      name: "Gold",
      price: 1000,
      monthlyApplications: Infinity,
      features: ["Unlimited internship applications", "Premium Resume Builder access", "24/7 Priority support"],
    },
  },
  PAYMENT_WINDOW_IST: {
    // Development: allow payment anytime (00:00 - 23:59 IST). Production window: 5:00 - 11:45 IST
    startHour: Number(process.env.PAYMENT_START_HOUR ?? 0),
    startMinute: Number(process.env.PAYMENT_START_MINUTE ?? 0),
    endHour: Number(process.env.PAYMENT_END_HOUR ?? 23),
    endMinute: Number(process.env.PAYMENT_END_MINUTE ?? 59),
  },

  // 4. Premium Resume Builder
  RESUME_GENERATION_PRICE_INR: Number(process.env.RESUME_GENERATION_PRICE_INR || 50),

  // 5. Multi-Language Support
  SUPPORTED_LANGUAGES: ["en", "es", "hi", "pt", "zh", "fr"],
  OTP_REQUIRED_LANGUAGES: ["fr"],

  // 6. Login History & Device-Based Auth
  MOBILE_LOGIN_WINDOW_IST: {
    startHour: 10,
    startMinute: 0,
    endHour: 13,
    endMinute: 0,
  },
};
