# internsurf Android App (Kotlin + Jetpack Compose)

Native Android application consuming the **exact same Express + MongoDB backend APIs** as the web app (`http://10.0.2.2:5000/api/` on emulator, or your deployed HTTPS backend URL in production).

## Architecture Decision
- **Kotlin + Jetpack Compose** chosen for native camera/microphone permissions, push notifications (FCM), `EncryptedSharedPreferences` token storage, deep links, and full APK/AAB release readiness without wrapping the site in a WebView.

## Setup & Release Steps
1. Open `d:\builtit\android` in Android Studio.
2. Add your `google-services.json` from Firebase Console into `app/` for Google Auth & FCM Push Notifications.
3. Update `BASE_URL` in `ApiClient.kt` to your production HTTPS backend URL before releasing.
4. Build APK / AAB via **Build → Generate Signed Bundle / APK**.
5. Upload the `.aab` file to **Google Play Console** to publish.
