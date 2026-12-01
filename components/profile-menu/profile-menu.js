import { fillAvatar } from "../avatar/avatar.js";

// The account menu and the avatar button in the top bar that opens it.
let profileBtn = null;
let profileMenu = null;

function isOpen() {
    return profileMenu && !profileMenu.classList.contains("hidden");
}

function setOpen(open) {
    profileMenu.classList.toggle("hidden", !open);
    profileBtn.setAttribute("aria-expanded", String(open));
    if (open) {
        const firstItem = profileMenu.querySelector(".menu-item");
        firstItem?.focus({ preventScroll: true });
    }
}

function navigateFromMenu(callback) {
    closeProfileMenu(false);
    callback?.();
}

export function setupProfileMenu({ onLogout, onLeaderboard, onFlashcards, onAbout }) {
    profileBtn = document.getElementById("profile-btn");
    profileMenu = document.getElementById("profile-menu");

    profileBtn.addEventListener("click", () => setOpen(!isOpen()));
    document.getElementById("profile-close").addEventListener("click", closeProfileMenu);

    document.getElementById("leaderboard-menu-btn").addEventListener("click", () =>
        navigateFromMenu(onLeaderboard)
    );
    document.getElementById("flashcards-menu-btn").addEventListener("click", () =>
        navigateFromMenu(onFlashcards)
    );
    document.getElementById("about-menu-btn").addEventListener("click", () =>
        navigateFromMenu(onAbout)
    );

    document.addEventListener("click", (event) => {
        if (!isOpen()) return;
        if (profileMenu.contains(event.target) || profileBtn.contains(event.target)) return;
        setOpen(false);
    });

    const logoutBtn = document.getElementById("logout-btn");
    logoutBtn.addEventListener("click", async () => {
        logoutBtn.disabled = true;
        try {
            await onLogout();
        } catch (error) {
            console.error("Sign-out failed:", error);
            logoutBtn.disabled = false;
        }
    });
}

// Closes the menu and returns focus to its button; false if it wasn't open.
export function closeProfileMenu(restoreFocus = true) {
    if (!isOpen()) return false;
    setOpen(false);
    if (restoreFocus) profileBtn.focus();
    return true;
}

export function renderProfile(user) {
    const name = user.displayName || user.email;
    fillAvatar(document.getElementById("profile-avatar"), user, 96);

    profileBtn.title = name;
    profileBtn.setAttribute("aria-label", `Account menu for ${name}`);
}
