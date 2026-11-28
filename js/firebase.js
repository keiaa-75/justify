// Firebase setup and auth helpers, shared by every page.
// The config values identify the project; they are not secrets.
// Access is enforced by Firebase Auth + Firestore security rules, not by hiding this file.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyAqbCccJWKbdQXDoYa7P43tHeLBQTN4wEg",
    authDomain: "ethics-justify.firebaseapp.com",
    projectId: "ethics-justify",
    storageBucket: "ethics-justify.firebasestorage.app",
    messagingSenderId: "304186342033",
    appId: "1:304186342033:web:8a2bb0a526bb2f1b431d30"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export const ALLOWED_DOMAIN = "cvsu.edu.ph";

/**
 * True only for a signed-in, verified account on the allowed domain.
 * This is a convenience check for the UI. The real enforcement is done
 * by the Firestore security rules (added in a later step).
 */
export function isAllowedUser(user) {
    if (!user || !user.email || !user.emailVerified) return false;
    return user.email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`);
}

/**
 * Opens the Google sign-in popup and rejects accounts outside the allowed domain.
 * Popup is used instead of redirect because the redirect flow is unreliable
 * when the site (github.io) and authDomain (firebaseapp.com) differ.
 */
export async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    // "hd" only pre-filters Google's account picker; it is a hint, not security.
    provider.setCustomParameters({ hd: ALLOWED_DOMAIN, prompt: "select_account" });

    const { user } = await signInWithPopup(auth, provider);

    if (!isAllowedUser(user)) {
        const email = user.email;
        await signOut(auth);

        const error = new Error("Account is not on the allowed domain.");
        error.code = "justify/domain-not-allowed";
        error.email = email;
        throw error;
    }

    return user;
}

export function signOutUser() {
    return signOut(auth);
}

/** Calls callback(user | null) now and whenever the sign-in state changes. */
export function watchAuth(callback) {
    return onAuthStateChanged(auth, callback);
}