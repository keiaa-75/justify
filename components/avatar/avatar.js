// photo urls end in "=s96-c"; request the size we need
function sizedPhoto(url, size) {
    return url.replace(/=s\d+-c$/, `=s${size}-c`);
}

// shows the google photo, or the user's initial when there is no photo
export function fillAvatar(container, user, size) {
    const initial = (user.displayName || user.email || "?").trim().charAt(0).toUpperCase();
    container.textContent = "";

    if (!user.photoURL) {
        container.textContent = initial;
        return;
    }

    const img = document.createElement("img");
    img.alt = "";
    // the image host can refuse requests that carry a referrer
    img.referrerPolicy = "no-referrer";
    img.src = sizedPhoto(user.photoURL, size);
    img.addEventListener("error", () => {
        container.textContent = initial;
    });
    container.appendChild(img);
}

// initials on a plain tile, for people who have no photo (the historical figures)
export function createMonogram(name) {
    const words = name.trim().split(/\s+/);
    const initials = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0][0];

    const tile = document.createElement("div");
    tile.className = "monogram";
    tile.textContent = initials.toUpperCase();
    tile.setAttribute("role", "img");
    tile.setAttribute("aria-label", name);
    return tile;
}
