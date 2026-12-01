function tabButtons() {
    return document.querySelectorAll(".tabbar .tab");
}

// css reads body[data-view] to decide what a phone shows
export function setActiveTab(view) {
    document.body.dataset.view = view;

    tabButtons().forEach((tab) => {
        const isActive = tab.dataset.view === view;
        tab.classList.toggle("active", isActive);
        if (isActive) {
            tab.setAttribute("aria-current", "page");
        } else {
            tab.removeAttribute("aria-current");
        }
    });
}

export function setupTabbar({ onSelect }) {
    tabButtons().forEach((tab) => {
        tab.addEventListener("click", () => onSelect(tab.dataset.view));
    });
}
