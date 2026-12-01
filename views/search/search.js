// the dedicated search view: live results as you type.
// episodes and members are rendered as a Spotify-style list row:
// cover art on the left, title and subtitle in the middle, three-dot menu on the right.
import { episodesData } from "../../data/episodes.js";
import { membersData } from "../../data/members.js";
import { figuresData } from "../../data/figures.js";
import { createMonogram } from "../../components/avatar/avatar.js";

let handlers = null;

//   onSelectEpisode(episode)
//   onSelectMember(member)
//   onSelectFigure(figure)
export function setupSearchView(settings) {
    handlers = settings;
}

// renders live search results for the given query.
// empty query shows the prompt; no matches shows "No results found".
export function showSearchResults(query) {
    const prompt = document.getElementById("search-prompt");
    const noResults = document.getElementById("search-no-results");
    const resultsList = document.getElementById("search-results");

    prompt.classList.add("hidden");
    noResults.classList.add("hidden");
    resultsList.innerHTML = "";

    if (!query) {
        prompt.classList.remove("hidden");
        return;
    }

    const q = query.toLowerCase();
    const episodes = episodesData.filter(
        (ep) => ep.title.toLowerCase().includes(q) || ep.speaker.toLowerCase().includes(q)
    );
    const members = membersData.filter(
        (m) => m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)
    );

    const figures = figuresData.filter(
        (f) => f.name.toLowerCase().includes(q) || f.role.toLowerCase().includes(q)
    );

    const results = [
        ...episodes.map((ep) => ({ ...ep, __type: "episode" })),
        ...members.map((m) => ({ ...m, __type: "member" })),
        ...figures.map((f) => ({ ...f, __type: "figure" })),
    ];

    if (results.length === 0) {
        noResults.classList.remove("hidden");
        return;
    }

    resultsList.replaceChildren(
        ...results.map((item) => {
            const row = document.createElement("div");
            row.className = "search-result-item";
            row.tabIndex = 0;
            row.setAttribute("role", "button");
            row.setAttribute("aria-label", item.__type === "episode" ? item.title : item.name);

            // cover art
            let cover;
            if (item.__type === "episode") {
                cover = document.createElement("img");
                cover.src = item.cover;
                cover.alt = "";
                cover.loading = "lazy";
                cover.addEventListener("error", () => {
                    cover.replaceWith(createMonogram(item.title));
                }, { once: true });
            } else if (item.avatar) {
                cover = document.createElement("img");
                cover.src = item.avatar;
                cover.alt = "";
                cover.loading = "lazy";
                cover.addEventListener("error", () => {
                    cover.replaceWith(createMonogram(item.name));
                }, { once: true });
            } else {
                cover = createMonogram(item.name);
            }
            cover.classList.add("search-cover");

            // text content
            const textWrap = document.createElement("div");
            textWrap.className = "search-text";

            const title = document.createElement("div");
            title.className = "search-title";
            title.textContent = item.__type === "episode" ? item.title : item.name;

            const subtitle = document.createElement("div");
            subtitle.className = "search-subtitle";
            if (item.__type === "episode") {
                subtitle.textContent = `Episode • ${item.speaker}`;
            } else {
                subtitle.textContent = item.role;
            }

            textWrap.appendChild(title);
            textWrap.appendChild(subtitle);

            // three-dot menu
            const menu = document.createElement("button");
            menu.className = "search-menu";
            menu.setAttribute("aria-label", "More options");
            menu.innerHTML = '<span class="icon">more_vert</span>';
            menu.addEventListener("click", (event) => {
                event.stopPropagation();
            });

            row.appendChild(cover);
            row.appendChild(textWrap);
            row.appendChild(menu);

            row.addEventListener("click", () => {
                if (item.__type === "episode") {
                    handlers.onSelectEpisode(item);
                } else if (item.__type === "figure") {
                    handlers.onSelectFigure(item);
                } else {
                    handlers.onSelectMember(item);
                }
            });

            return row;
        })
    );
}
