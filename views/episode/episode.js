// the episode page: video area, details and the list of next episodes
import { episodesData } from "../../data/episodes.js";
import { membersData } from "../../data/members.js";
import { setHeartState } from "../../components/heart-button/heart-button.js";
import { createMemberChip } from "../../components/member-chip/member-chip.js";
import { createNextItem } from "../../components/next-item/next-item.js";

let view = null;
let mainContent = null;
let handlers = null;
let viewOpen = false;
let lastFocused = null;
let homeScroll = 0;

//   onBack()
//   onToggleSaved()
//   onShare()
//   onSelectEpisode(episode)
//   onSelectMember(member)
export function setupEpisodeView(settings) {
    handlers = settings;
    view = document.getElementById("episode-view");
    mainContent = document.querySelector(".main-content");

    document.getElementById("ev-back").addEventListener("click", handlers.onBack);
    document.getElementById("ev-heart").addEventListener("click", handlers.onToggleSaved);
    document.getElementById("ev-share").addEventListener("click", handlers.onShare);
}

export function getVideoContainer() {
    return document.getElementById("ev-video");
}

export function isEpisodeViewOpen() {
    return viewOpen;
}

export function renderEpisodeView(ep) {
    document.getElementById("ev-title").textContent = ep.title;
    document.getElementById("ev-meta").textContent = ep.speaker;
    renderEpisodeDetails(ep);
    renderNextList(ep);
}

function renderEpisodeDetails(ep) {
    document.getElementById("ev-desc").textContent = ep.abstract || ep.description || "";

    const runtimePill = document.getElementById("ev-runtime-pill");
    runtimePill.textContent = "";
    runtimePill.classList.add("hidden");

    // an episode without memberIds falls back to the members who point to it
    const featured = membersData.filter((m) =>
        Array.isArray(ep.memberIds)
            ? ep.memberIds.includes(m.id)
            : m.episodeId === ep.id
    );

    document.getElementById("ev-members").replaceChildren(...featured.map((m) => createMemberChip(m, handlers.onSelectMember)));
    document.getElementById("ev-members-section").classList.toggle("hidden", featured.length === 0);
}

// every other episode, starting with the one after the current one
function renderNextList(current) {
    const start = episodesData.indexOf(current);
    const items = [];

    for (let step = 1; step < episodesData.length; step++) {
        const ep = episodesData[(start + step) % episodesData.length];
        items.push(createNextItem(ep, handlers.onSelectEpisode));
    }

    document.getElementById("ev-next").replaceChildren(...items);
}

// the page scrolls itself on phones and inside the main panel on desktop
export function scrollEpisodeToTop() {
    view.scrollTop = 0;
    mainContent.scrollTop = 0;
}

export function showEpisodeView() {
    if (viewOpen) return;
    viewOpen = true;
    lastFocused = document.activeElement;
    homeScroll = mainContent.scrollTop;
    view.classList.remove("is-away");
    document.body.classList.add("episode-open");
    handlers?.onVisibilityChange?.(true);
    scrollEpisodeToTop();
    view.focus({ preventScroll: true });
}

export function hideEpisodeView() {
    if (!viewOpen) return;
    viewOpen = false;
    view.classList.add("is-away");
    document.body.classList.remove("episode-open");
    handlers?.onVisibilityChange?.(false);
    mainContent.scrollTop = homeScroll;

    if (lastFocused && document.contains(lastFocused)) {
        lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
}

export function setEpisodeViewSaved(saved) {
    setHeartState(document.getElementById("ev-heart"), saved);
}
