import { cloneTemplate } from "../../app/loader.js";
import { createMonogram } from "../avatar/avatar.js";

export function createMemberChip(member, onSelect) {
    const chip = cloneTemplate("member-chip-template");

    const img = chip.querySelector("img");
    if (member.avatar) {
        img.src = member.avatar;
        img.alt = member.name;
        img.loading = "lazy";
        img.addEventListener("error", () => img.replaceWith(createMonogram(member.name)), { once: true });
    } else {
        img.replaceWith(createMonogram(member.name));
    }

    chip.querySelector(".ev-member-name").textContent = member.name;
    chip.querySelector(".ev-member-role").textContent = member.role;

    if (onSelect) {
        chip.tabIndex = 0;
        chip.setAttribute("role", "link");
        chip.addEventListener("click", () => onSelect(member));
        chip.addEventListener("keydown", (event) => {
            if (event.key === "Enter") onSelect(member);
        });
    }

    return chip;
}
