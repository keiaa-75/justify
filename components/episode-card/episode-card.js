import { cloneTemplate } from "../../app/loader.js";

export function createEpisodeCard(ep, onSelect) {
    const card = cloneTemplate("episode-card-template");

    const img = card.querySelector("img");
    img.src = ep.cover;
    img.alt = ep.title;

    card.querySelector(".hover-play-btn").setAttribute("aria-label", `Play ${ep.title}`);

    const title = card.querySelector(".card-title");
    title.textContent = ep.title;
    title.title = ep.title;

    card.querySelector(".card-subtitle").textContent = ep.speaker;

    card.addEventListener("click", () => onSelect(ep));
    return card;
}
