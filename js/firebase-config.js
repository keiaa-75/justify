// Firebase initialisation shared by every page.
// These values identify the project; they are not secrets.
// Access is enforced by Firebase Auth + Firestore security rules, not by hiding this file.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyAqbCccJWKbdQXDoYa7P43tHeLBQTN4wEg",
    authDomain: "ethics-justify.firebaseapp.com",
    projectId: "ethics-justify",
    storageBucket: "ethics-justify.firebasestorage.app",
    messagingSenderId: "304186342033",
    appId: "1:304186342033:web:8a2bb0a526bb2f1b431d30"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);