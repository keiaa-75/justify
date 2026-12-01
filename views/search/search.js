// the dedicated search view: live results as you type.
// episodes and members are rendered as a clickable list.
import { episodesData } from "../../data/episodes.js";
import { membersData } from "../../data/members.js";

let handlers = null;

//   onSelectEpisode(episode)
//   onSelectMember(member)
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

    const results = [
        ...episodes.map((ep) => ({ ...ep, __type: "episode" })),
        ...members.map((m) => ({ ...m, __type: "member" })),
    ];

    if (results.length === 0) {
        noResults.classList.remove("hidden");
        return;
    }

    resultsList.replaceChildren(
        ...results.map((item) => {
            const el = document.createElement("div");
            el.className = "search-result-item";
            el.textContent = item.__type === "episode" ? item.title : item.name;
            el.addEventListener("click", () => {
                if (item.__type === "episode") {
                    handlers.onSelectEpisode(item);
                } else {
                    handlers.onSelectMember(item);
                }
            });
            return el;
        })
    );
}
