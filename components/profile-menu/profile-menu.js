// the account menu, plus the avatar button in the top bar that opens it
import { fillAvatar } from "../avatar/avatar.js";

let profileBtn = null;
let profileMenu = null;

function isOpen() {
    return !profileMenu.classList.contains("hidden");
}

function setOpen(open) {
    profileMenu.classList.toggle("hidden", !open);
    profileBtn.setAttribute("aria-expanded", String(open));
}

export function setupProfileMenu({ onLogout }) {
    profileBtn = document.getElementById("profile-btn");
    profileMenu = document.getElementById("profile-menu");
    const logoutBtn = document.getElementById("logout-btn");

    profileBtn.addEventListener("click", () => setOpen(!isOpen()));
    document.getElementById("profile-close").addEventListener("click", closeProfileMenu);

    document.addEventListener("click", (event) => {
        if (!isOpen()) return;
        if (profileMenu.contains(event.target) || profileBtn.contains(event.target)) return;
        setOpen(false);
    });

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

// closes the menu and returns focus to its button; false if it wasn't open
export function closeProfileMenu(restoreFocus = true) {
    if (!isOpen()) return false;
    setOpen(false);
    if (restoreFocus) profileBtn.focus();
    return true;
}

export function renderProfile(user) {
    const name = user.displayName || user.email;

    fillAvatar(document.getElementById("profile-avatar"), user, 96);
    fillAvatar(document.getElementById("menu-avatar"), user, 192);

    document.getElementById("menu-name").textContent = name;
    document.getElementById("menu-email").textContent = user.email;
    document.getElementById("logout-btn").disabled = false;

    profileBtn.title = name;
    profileBtn.setAttribute("aria-label", `Account menu for ${name}`);
}
