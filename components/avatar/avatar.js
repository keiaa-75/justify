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
