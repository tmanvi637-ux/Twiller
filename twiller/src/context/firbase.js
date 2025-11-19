
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAr2ODW-LysgTeZaK6rNswmUUlZdN0PO9A",
  authDomain: "twitter-clone-9dafb.firebaseapp.com",
  projectId: "twitter-clone-9dafb",
  storageBucket: "twitter-clone-9dafb.firebasestorage.app",
  messagingSenderId: "147084614955",
  appId: "1:147084614955:web:8ae4cdbb7337820da0796e",
  measurementId: "G-VWZYED5HJD"
};

const app = initializeApp(firebaseConfig);
export const auth=getAuth(app)
export default app
// const analytics = getAnalytics(app);
