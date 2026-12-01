import { cloneTemplate } from "../../app/loader.js";

function formatDuration(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

// a numbered, Spotify-style track row for one episode
export function createEpisodeRow(ep, number, onSelect) {
    const row = cloneTemplate("episode-row-template");

    row.querySelector(".episode-row-index").textContent = number;
    const img = row.querySelector("img");
    img.src = ep.cover;
    img.alt = "";
    row.querySelector(".episode-row-title").textContent = ep.title;
    row.querySelector(".episode-row-sub").textContent = ep.speaker;
    row.querySelector(".episode-row-time").textContent = formatDuration(ep.durationSeconds);

    row.addEventListener("click", () => onSelect(ep));
    return row;
}
