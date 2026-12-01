import { cloneTemplate } from "../../app/loader.js";

export function renderSavedList(episodes, onSelect) {
    const items = episodes.map((ep) => {
        const item = cloneTemplate("saved-item-template");
        item.textContent = ep.title;
        item.addEventListener("click", () => onSelect(ep));
        return item;
    });

    document.getElementById("saved-list").replaceChildren(...items);
}
