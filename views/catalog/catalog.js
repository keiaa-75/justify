import { episodesData } from "../../data/episodes.js";
import { membersData } from "../../data/members.js";
import { figuresData } from "../../data/figures.js";
import { createEpisodeCard } from "../../components/episode-card/episode-card.js";
import { createMemberCard } from "../../components/member-card/member-card.js";

let handlers = null;

export function setupCatalogView(settings) {
    handlers = settings;
    document.getElementById("catalog-back").addEventListener("click", handlers.onBack);
}

export function showCatalog(category) {
    const grid = document.getElementById("catalog-grid");
    const heading = document.getElementById("catalog-heading");
    const count = document.getElementById("catalog-count");
    const empty = document.getElementById("catalog-empty");

    let cards;
    if (category === "members") {
        heading.textContent = "Group 1";
        count.textContent = `${membersData.length} members`;
        cards = membersData.map((member) =>
            createMemberCard(member, handlers.onSelectMember)
        );
    } else if (category === "figures") {
        heading.textContent = "Historical figures";
        count.textContent = `${figuresData.length} figures`;
        cards = figuresData.map((figure) =>
            createMemberCard(figure, handlers.onSelectFigure)
        );
    } else {
        heading.textContent = "Trending episodes";
        count.textContent = `${episodesData.length} episodes`;
        cards = episodesData.map((episode) =>
            createEpisodeCard(episode, handlers.onSelectEpisode)
        );
    }

    empty.classList.toggle("hidden", cards.length > 0);
    grid.replaceChildren(...cards);
    document.body.dataset.view = "catalog";
    document.querySelector(".main-content")?.scrollTo(0, 0);
}
