// Shared authentication helpers for every page.
import {
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { auth } from "./firebase-config.js";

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