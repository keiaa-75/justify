import { cloneTemplate } from "../../app/loader.js";

export function createMemberCard(member, onSelect) {
    const card = cloneTemplate("member-card-template");

    const img = card.querySelector("img");
    img.src = member.avatar;
    img.alt = member.name;

    const name = card.querySelector(".card-title");
    name.textContent = member.name;
    name.title = member.name;

    card.querySelector(".card-subtitle").textContent = member.role;

    card.addEventListener("click", () => onSelect(member));
    return card;
}
