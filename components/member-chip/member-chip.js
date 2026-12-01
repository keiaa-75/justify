import { cloneTemplate } from "../../app/loader.js";

export function createMemberChip(member) {
    const chip = cloneTemplate("member-chip-template");

    const img = chip.querySelector("img");
    img.src = member.avatar;
    img.alt = member.name;

    chip.querySelector(".ev-member-name").textContent = member.name;
    chip.querySelector(".ev-member-role").textContent = member.role;

    return chip;
}
