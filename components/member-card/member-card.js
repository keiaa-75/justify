import { cloneTemplate } from "../../app/loader.js";
import { createMonogram } from "../avatar/avatar.js";

export function createMemberCard(member, onSelect) {
    const card = cloneTemplate("member-card-template");

    const img = card.querySelector("img");
    if (member.avatar) {
        img.src = member.avatar;
        img.alt = member.name;
        img.loading = "lazy";
        img.addEventListener("error", () => img.replaceWith(createMonogram(member.name)), { once: true });
    } else {
        img.replaceWith(createMonogram(member.name));
    }

    const name = card.querySelector(".card-title");
    name.textContent = member.name;
    name.title = member.name;

    card.querySelector(".card-subtitle").textContent = member.role;

    card.addEventListener("click", () => onSelect(member));
    return card;
}
