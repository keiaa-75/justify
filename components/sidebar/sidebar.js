import { resolveLibraryItems } from "../../data/library-items.js";

function createSidebarItem(item, onSelect) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "saved-item";
    button.setAttribute("aria-label", `Open ${item.typeLabel}: ${item.title}`);

    if (item.image) {
        const image = document.createElement("img");
        image.className = "saved-item-image";
        image.src = item.image;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => {
            const initials = document.createElement("span");
            initials.className = "saved-item-image saved-item-initials";
            initials.textContent = item.title.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
            image.replaceWith(initials);
        }, { once: true });
        button.appendChild(image);
    } else {
        const icon = document.createElement("span");
        icon.className = "saved-item-image saved-item-icon icon";
        icon.textContent = item.icon;
        button.appendChild(icon);
    }

    const copy = document.createElement("span");
    copy.className = "saved-item-copy";
    const title = document.createElement("strong");
    title.textContent = item.title;
    const type = document.createElement("span");
    type.textContent = item.typeLabel;
    copy.append(title, type);
    button.appendChild(copy);
    button.addEventListener("click", () => onSelect(item));
    return button;
}

export function renderSavedList(savedItems, onSelect) {
    const items = resolveLibraryItems(savedItems);
    document.getElementById("saved-list").replaceChildren(...items.map((item) => createSidebarItem(item, onSelect)));
    document.getElementById("sidebar-library-empty").classList.toggle("hidden", items.length > 0);
}
