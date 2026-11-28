import {
    ALLOWED_DOMAIN,
    isAllowedUser,
    signInWithGoogle,
    signOutUser,
    watchAuth
} from "./firebase.js";

const googleBtn = document.getElementById("google-btn");
const googleLabel = document.getElementById("google-btn-label");
const errorBox = document.getElementById("login-error");

let signInInProgress = false;

function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.remove("hidden");
}

function clearError() {
    errorBox.textContent = "";
    errorBox.classList.add("hidden");
}

function setLoading(isLoading, label = "Continue with Google") {
    googleBtn.disabled = isLoading;
    googleBtn.classList.toggle("is-loading", isLoading);
    googleLabel.textContent = label;
}

/** Turns an auth error into a friendly message (null = show nothing). */
function describeError(error) {
    console.error("Sign-in error:", error);

    switch (error.code) {
        case "justify/domain-not-allowed":
            return `${error.email || "That account"} isn't a CvSU account. Please sign in with your @${ALLOWED_DOMAIN} Google account.`;
        case "auth/popup-closed-by-user":
            return "The sign-in window was closed before you finished.";
        case "auth/cancelled-popup-request":
            return null;
        case "auth/popup-blocked":
            return "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.";
        case "auth/network-request-failed":
            return "Network error. Check your connection and try again.";
        case "auth/unauthorized-domain":
            return "This site's address isn't authorized in Firebase yet (Authentication → Settings → Authorized domains).";
        case "auth/operation-not-allowed":
            return "Google sign-in isn't enabled in the Firebase console yet.";
        default:
            return "Something went wrong while signing in. Please try again.";
    }
}

googleBtn.addEventListener("click", async () => {
    clearError();
    signInInProgress = true;
    setLoading(true, "Waiting for Google…");

    try {
        await signInWithGoogle();
        // Success: watchAuth below redirects to the app.
        setLoading(true, "Signing you in…");
    } catch (error) {
        const message = describeError(error);
        if (message) showError(message);
        setLoading(false);
    } finally {
        signInInProgress = false;
    }
});

// Already signed in with a valid account: skip the login screen.
// Leftover session from a non-CvSU account: sign it out.
watchAuth(async (user) => {
    if (!user) return;

    if (isAllowedUser(user)) {
        window.location.replace("index.html");
    } else if (!signInInProgress) {
        await signOutUser();
    }
});