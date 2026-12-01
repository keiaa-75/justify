import { ALLOWED_DOMAIN, signInWithGoogle } from "../../services/firebase.js";

let googleButton = null;
let googleLabel = null;
let errorBox = null;

function setError(message) {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.classList.remove("hidden");
}

function clearError() {
    if (!errorBox) return;
    errorBox.textContent = "";
    errorBox.classList.add("hidden");
}

function setLoading(isLoading, label = "Continue with Google") {
    if (!googleButton || !googleLabel) return;
    googleButton.disabled = isLoading;
    googleButton.classList.toggle("is-loading", isLoading);
    googleLabel.textContent = label;
}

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

export function setupLoginView() {
    googleButton = document.getElementById("google-btn");
    googleLabel = document.getElementById("google-btn-label");
    errorBox = document.getElementById("login-error");

    if (!googleButton || googleButton.dataset.authReady === "true") return;
    googleButton.dataset.authReady = "true";

    googleButton.addEventListener("click", async () => {
        clearError();
        setLoading(true, "Waiting for Google…");

        try {
            await signInWithGoogle();
            // The central Firebase observer updates the store and router.
            setLoading(true, "Signing you in…");
        } catch (error) {
            const message = describeError(error);
            if (message) setError(message);
            setLoading(false);
        }
    });
}

export function showLoginError(message) {
    setError(message);
}

export function clearLoginError() {
    clearError();
}
