// the two carousels: episodes and group members
import { episodesData } from "../../data/episodes.js";
import { membersData } from "../../data/members.js";
import { figuresData } from "../../data/figures.js";
import { setupCarousel } from "../../components/carousel/carousel.js";
import { createEpisodeCard } from "../../components/episode-card/episode-card.js";
import { createMemberCard } from "../../components/member-card/member-card.js";
import { getState } from "../../app/store.js";

let episodeCarousel = null;
let memberCarousel = null;
let figureCarousel = null;
let handlers = null;

//   onSelectEpisode(episode)
//   onSelectMember(member)
//   onSelectFigure(figure)
//   onShowAll(category)
export function setupHomeView(settings) {
    handlers = settings;
    episodeCarousel = setupCarousel(document.getElementById("episodes-grid").parentElement);
    memberCarousel = setupCarousel(document.getElementById("members-grid").parentElement);
    figureCarousel = setupCarousel(document.getElementById("figures-grid").parentElement);

    document.getElementById("show-all-episodes").addEventListener("click", () => handlers.onShowAll("episodes"));
    document.getElementById("show-all-members").addEventListener("click", () => handlers.onShowAll("members"));
    document.getElementById("show-all-figures").addEventListener("click", () => handlers.onShowAll("figures"));
}

function renderEpisodes(list) {
    document.getElementById("no-episodes-msg").classList.toggle("hidden", list.length > 0);
    episodeCarousel.setCards(list.map((ep) => createEpisodeCard(ep, handlers.onSelectEpisode)));
}

function renderMembers(list) {
    document.getElementById("no-members-msg").classList.toggle("hidden", list.length > 0);
    memberCarousel.setCards(list.map((member) => createMemberCard(member, handlers.onSelectMember)));
}

function renderFigures(list) {
    document.getElementById("figures-section").classList.toggle("hidden", list.length === 0);
    figureCarousel.setCards(list.map((figure) => createMemberCard(figure, handlers.onSelectFigure)));
}

// shows what matches the query; an empty query shows everything
export function showResults(query = "") {
    renderEpisodes(episodesData.filter(
        (ep) =>
            ep.title.toLowerCase().includes(query) ||
            ep.speaker.toLowerCase().includes(query)
    ));
    renderMembers(membersData.filter(
        (m) =>
            m.name.toLowerCase().includes(query) ||
            m.role.toLowerCase().includes(query)
    ));
    renderFigures(figuresData.filter(
        (f) =>
            f.name.toLowerCase().includes(query) ||
            f.role.toLowerCase().includes(query)
    ));
}

// shows saved episodes from Your Library
export function showLibrary() {
    const saved = getState().savedEpisodes;
    document.getElementById("no-episodes-msg").classList.toggle("hidden", saved.length > 0);
    document.getElementById("no-members-msg").classList.add("hidden");
    episodeCarousel.setCards(saved.map((ep) => createEpisodeCard(ep, handlers.onSelectEpisode)));
    memberCarousel.setCards([]);
    renderFigures([]);
}

export function animateResults() {
    episodeCarousel.animateCards();
    memberCarousel.animateCards();
    figureCarousel.animateCards();
}
