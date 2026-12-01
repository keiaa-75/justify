import { cloneTemplate } from "../../app/loader.js";

export function createNextItem(ep, onSelect) {
    const item = cloneTemplate("next-item-template");

    item.querySelector("img").src = ep.cover;
    item.querySelector(".next-item-title").textContent = ep.title;
    item.querySelector(".next-item-sub").textContent = ep.speaker;

    item.addEventListener("click", () => onSelect(ep));
    return item;
}
