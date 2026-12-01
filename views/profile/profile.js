// the profile page for a group member or a historical figure.
// a Spotify-style artist view: hero, play button, about, and the episodes they appear in.
import { episodesData } from "../../data/episodes.js";
import { membersData } from "../../data/members.js";
import { figuresData } from "../../data/figures.js";
import { createEpisodeRow } from "../../components/episode-row/episode-row.js";
import { createMonogram } from "../../components/avatar/avatar.js";

let handlers = null;
let current = [];

//   onBack()
//   onSelectEpisode(episode)
export function setupProfileView(settings) {
    handlers = settings;
    document.getElementById("profile-back").addEventListener("click", handlers.onBack);
    document.getElementById("profile-play").addEventListener("click", () => {
        if (current.length) handlers.onSelectEpisode(current[0]);
    });
}

// an episode without memberIds falls back to the members who point to it
function episodesForMember(member) {
    return episodesData.filter((ep) =>
        Array.isArray(ep.memberIds) ? ep.memberIds.includes(member.id) : member.episodeId === ep.id
    );
}

function episodesForFigure(figure) {
    return episodesData.filter((ep) => figure.episodeIds.includes(ep.id));
}

// kind is "member" or "figure"; returns false when the id doesn't exist
export function showProfile(kind, id) {
    const isFigure = kind === "figure";
    const person = (isFigure ? figuresData : membersData).find((p) => p.id === id);
    if (!person) return false;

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
    document.getElementById("profile-kind").textContent = isFigure ? "Historical figure" : "Group 1";
    document.getElementById("profile-name").textContent = person.name;
    document.getElementById("profile-meta").textContent = isFigure
        ? `${person.role} · ${person.years} · ${count}`
        : `${person.role} · ${count}`;

    // members only show an About section once they have a bio
    document.getElementById("profile-bio").textContent = person.bio || "";
    document.getElementById("profile-about-section").classList.toggle("hidden", !person.bio);

    document.getElementById("profile-play").classList.toggle("hidden", current.length === 0);
    document.getElementById("profile-empty").classList.toggle("hidden", current.length > 0);
    document.getElementById("profile-episodes").replaceChildren(
        ...current.map((ep, i) => createEpisodeRow(ep, i + 1, handlers.onSelectEpisode))
    );

    document.title = `${person.name} — Justify`;
    document.body.dataset.view = "profile";
    document.querySelector(".main-content")?.scrollTo(0, 0);
    return true;
}
