// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyATY7UJQlKPHsdIrkAew7dRVtjv89NaaYQ",
  authDomain: "internsurf-5e2b6.firebaseapp.com",
  projectId: "internsurf-5e2b6",
  storageBucket: "internsurf-5e2b6.firebasestorage.app",
  messagingSenderId: "682010207955",
  appId: "1:682010207955:web:081ba27ffd4417cee65626",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
export { auth, provider };
