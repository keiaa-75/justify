import { resolveLibraryItems } from "../../data/library-items.js";
import { createMonogram } from "../../components/avatar/avatar.js";

let handlers = null;
let currentItems = [];
let activeFilter = "all";

function createCover(item) {
    if (item.image) {
        const image = document.createElement("img");
        image.className = "library-item-image";
        image.src = item.image;
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => {
            const fallback = createMonogram(item.title);
            fallback.classList.add("library-item-image", "library-item-monogram");
            image.replaceWith(fallback);
        }, { once: true });
        return image;
    }

    const placeholder = document.createElement("span");
    placeholder.className = "library-item-image library-item-placeholder";
    const icon = document.createElement("span");
    icon.className = "icon";
    icon.textContent = item.icon;
    placeholder.appendChild(icon);
    return placeholder;
}

function createSavedRow(item) {
    const row = document.createElement("article");
    row.className = "library-item";

    const open = document.createElement("button");
    open.type = "button";
    open.className = "library-item-open";
    open.setAttribute("aria-label", `Open ${item.typeLabel}: ${item.title}`);
    open.appendChild(createCover(item));

    const copy = document.createElement("span");
    copy.className = "library-item-copy";
    const type = document.createElement("span");
    type.className = "library-item-type";
    type.textContent = item.typeLabel;
    const title = document.createElement("strong");
    title.className = "library-item-title";
    title.textContent = item.title;
    const subtitle = document.createElement("span");
    subtitle.className = "library-item-subtitle";
    subtitle.textContent = item.subtitle;
    copy.append(type, title, subtitle);
    open.appendChild(copy);
    open.addEventListener("click", () => handlers?.onSelect?.(item));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "library-item-remove";
    remove.setAttribute("aria-label", `Remove ${item.title} from Your Library`);
    remove.innerHTML = '<span class="icon" aria-hidden="true">favorite</span>';
    remove.addEventListener("click", () => handlers?.onRemove?.(item.type, item.id));

    row.append(open, remove);
    return row;
}

function render() {
    const filtered = activeFilter === "all"
        ? currentItems
        : currentItems.filter((item) => item.type === activeFilter);
    const list = document.getElementById("library-items");
    const empty = document.getElementById("library-empty");
    const emptyTitle = document.getElementById("library-empty-title");
    const emptyCopy = document.getElementById("library-empty-copy");
    const count = document.getElementById("library-page-count");

    count.textContent = `${currentItems.length} ${currentItems.length === 1 ? "saved item" : "saved items"}`;
    list.replaceChildren(...filtered.map(createSavedRow));
    empty.hidden = filtered.length > 0;

    if (currentItems.length === 0) {
        emptyTitle.textContent = "Nothing in your Library yet";
        emptyCopy.textContent = "Like an episode, figure, profile, or flashcard to keep it here.";
    } else if (filtered.length === 0) {
        const label = document.querySelector(`[data-library-filter="${activeFilter}"]`)?.textContent || "items";
        emptyTitle.textContent = `No saved ${label.toLowerCase()} yet`;
        emptyCopy.textContent = "When you like something, it will appear here.";
    }
}

export function setupLibraryView(settings) {
    handlers = settings;
    document.querySelectorAll("[data-library-filter]").forEach((button) => {
        button.addEventListener("click", () => {
            activeFilter = button.dataset.libraryFilter;
            document.querySelectorAll("[data-library-filter]").forEach((filter) => {
                const selected = filter === button;
                filter.classList.toggle("is-active", selected);
                filter.setAttribute("aria-pressed", String(selected));
            });
            render();
        });
    });
}

export function renderLibraryView(savedItems = []) {
    currentItems = resolveLibraryItems(savedItems);
    render();
}

export function showLibraryView(savedItems = []) {
    document.body.dataset.view = "library";
    renderLibraryView(savedItems);
    document.querySelector(".main-content")?.scrollTo(0, 0);
}
