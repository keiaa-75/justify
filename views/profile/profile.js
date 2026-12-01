// Spotify-inspired profile pages for group members and historical figures.
import { episodesData } from "../../data/episodes.js";
import { membersData } from "../../data/members.js";
import { figuresData } from "../../data/figures.js";
import { createEpisodeRow } from "../../components/episode-row/episode-row.js";
import { createMonogram } from "../../components/avatar/avatar.js";
import { showToast } from "../../components/toast/toast.js";

let handlers = null;
let current = [];
let currentPerson = null;
let currentKind = null;
let isFavorite = false;

function syncFavoriteButton(button) {
    if (!button || !currentPerson) return;
    button.classList.toggle("is-saved", isFavorite);
    button.setAttribute("aria-pressed", String(isFavorite));
    button.setAttribute(
        "aria-label",
        isFavorite
            ? `Remove ${currentPerson.name} from Your Library`
            : `Save ${currentPerson.name} to Your Library`
    );
    button.querySelector(".icon")?.classList.toggle("fill", isFavorite);
}

function toggleFavorite() {
    if (!currentPerson || !currentKind) return;
    const type = currentKind === "figure" ? "figure" : "profile";
    const nextSaved = handlers?.onToggleSaved?.(type, currentPerson.id);
    if (typeof nextSaved === "boolean") isFavorite = nextSaved;
    syncFavoriteButton(document.getElementById("profile-favorite"));
}

export function refreshProfileFavoriteState() {
    if (!currentPerson || !currentKind) return;
    const type = currentKind === "figure" ? "figure" : "profile";
    isFavorite = Boolean(handlers?.isSaved?.(type, currentPerson.id));
    syncFavoriteButton(document.getElementById("profile-favorite"));
}

async function shareProfile() {
    if (!currentPerson || !currentKind) return;
    const route = currentKind === "figure" ? "figure" : "member";
    const link = `${window.location.origin}${window.location.pathname}#/${route}/${currentPerson.id}`;

    try {
        await navigator.clipboard.writeText(link);
        showToast("Profile link copied to clipboard");
    } catch (error) {
        console.error("Copy failed:", error);
        showToast("Couldn't copy the profile link");
    }
}

// onBack()
// onSelectEpisode(episode)
// isSaved(type, id)
// onToggleSaved(type, id) -> saved state
export function setupProfileView(settings) {
    handlers = settings;
    document.getElementById("profile-back").addEventListener("click", handlers.onBack);
    document.getElementById("profile-play").addEventListener("click", () => {
        if (current.length) handlers.onSelectEpisode(current[0]);
    });
    document.getElementById("profile-favorite").addEventListener("click", toggleFavorite);
    document.getElementById("profile-share").addEventListener("click", shareProfile);
}

// An episode without memberIds falls back to the members who point to it.
function episodesForMember(member) {
    return episodesData.filter((ep) =>
        Array.isArray(ep.memberIds) ? ep.memberIds.includes(member.id) : member.episodeId === ep.id
    );
}

function episodesForFigure(figure) {
    return episodesData.filter((ep) => figure.episodeIds.includes(ep.id));
}

// kind is "member" or "figure"; returns false when the id doesn't exist.
export function showProfile(kind, id) {
    const isFigure = kind === "figure";
    const person = (isFigure ? figuresData : membersData).find((p) => p.id === id);
    if (!person) return false;

    currentPerson = person;
    currentKind = kind;
    current = isFigure ? episodesForFigure(person) : episodesForMember(person);

    const photo = document.getElementById("profile-photo");
    photo.replaceChildren();
    if (person.avatar) {
        const img = document.createElement("img");
        img.src = person.avatar;
        img.alt = person.name;
        img.loading = "lazy";
        img.addEventListener("error", () => img.replaceWith(createMonogram(person.name)), { once: true });
        photo.appendChild(img);
    } else {
        photo.appendChild(createMonogram(person.name));
    }

    const count = `${current.length} ${current.length === 1 ? "episode" : "episodes"}`;
    document.getElementById("profile-kind").textContent = isFigure ? "Historical figure" : "Group member";
    document.getElementById("profile-name").textContent = person.name;
    document.getElementById("profile-meta").textContent = isFigure
        ? `${person.role} · ${person.years} · ${count}`
        : `${person.role} · ${count}`;

    // Members only show an About section once they have a bio.
    document.getElementById("profile-bio").textContent = person.bio || "";
    document.getElementById("profile-about-section").classList.toggle("hidden", !person.bio);

    document.getElementById("profile-play").classList.toggle("hidden", current.length === 0);
    document.getElementById("profile-empty").classList.toggle("hidden", current.length > 0);
    document.getElementById("profile-episodes").replaceChildren(
        ...current.map((ep, i) => createEpisodeRow(ep, i + 1, handlers.onSelectEpisode))
    );

    const savedType = isFigure ? "figure" : "profile";
    isFavorite = Boolean(handlers?.isSaved?.(savedType, person.id));
    syncFavoriteButton(document.getElementById("profile-favorite"));

    document.title = `${person.name} — Justify`;
    document.body.dataset.view = "profile";
    document.querySelector(".main-content")?.scrollTo(0, 0);
    return true;
}
