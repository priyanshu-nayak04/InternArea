const admin = require("firebase-admin");

let firebaseApp = null;

function getFirebaseAdmin() {
  if (firebaseApp) return admin;
  if (admin.apps.length > 0) {
    firebaseApp = admin.apps[0];
    return admin;
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || !raw.trim()) {
    const err = new Error("Firebase Admin is not configured");
    err.statusCode = 503;
    throw err;
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    const err = new Error("Invalid Firebase service account configuration");
    err.statusCode = 503;
    throw err;
  }

  const requiredFields = ["project_id", "client_email", "private_key"];
  for (const field of requiredFields) {
    if (!serviceAccount[field] || typeof serviceAccount[field] !== "string") {
      const err = new Error("Incomplete Firebase service account configuration");
      err.statusCode = 503;
      throw err;
    }
  }

  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  return admin;
}

async function verifyFirebaseIdToken(idToken) {
  const fbAdmin = getFirebaseAdmin();
  return fbAdmin.auth().verifyIdToken(idToken);
}

module.exports = { getFirebaseAdmin, verifyFirebaseIdToken };
