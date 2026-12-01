let handlers = {};

export function setupAboutView({ onBack, onEpisodes, onFigures, onFlashcards }) {
    handlers = { onBack, onEpisodes, onFigures, onFlashcards };
    document.getElementById("about-back").addEventListener("click", () => handlers.onBack?.());
    document.getElementById("about-episodes-link").addEventListener("click", () => handlers.onEpisodes?.());
    document.getElementById("about-figures-link").addEventListener("click", () => handlers.onFigures?.());
    document.getElementById("about-study-link").addEventListener("click", () => handlers.onFlashcards?.());
}

export function showAboutView() {
    document.body.dataset.view = "about";
    document.querySelector(".main-content")?.scrollTo(0, 0);
}
