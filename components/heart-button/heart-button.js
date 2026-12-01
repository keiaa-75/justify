// the heart is one icon; saving just switches its fill axis.
// used by the episode view and the player bar, which style it their own way
export function setHeartState(button, saved) {
    button.classList.toggle("is-saved", saved);
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", saved ? "Remove from Your Library" : "Save to Your Library");
    button.querySelector(".icon").classList.toggle("fill", saved);
}
