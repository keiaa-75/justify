export function setQuizButtonVisible(visible) {
    const button = document.getElementById("topbar-quiz-btn");
    if (!button) return;

    button.classList.toggle("hidden", !visible);
    button.setAttribute("aria-hidden", String(!visible));
    button.tabIndex = visible ? 0 : -1;
}

export function setupTopbar({ onHome, onQuiz }) {
    setQuizButtonVisible(false);

    document.getElementById("reset-home-btn").addEventListener("click", onHome);

    // the logo is a link, but reloading the page would stop the audio
    document.querySelector(".brand-logo").addEventListener("click", (event) => {
        event.preventDefault();
        onHome();
    });

    document.getElementById("topbar-quiz-btn")?.addEventListener("click", onQuiz);
}
