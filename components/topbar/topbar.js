export function setupTopbar({ onHome, onQuiz }) {
    document.getElementById("reset-home-btn").addEventListener("click", onHome);

    // the logo is a link, but reloading the page would stop the audio
    document.querySelector(".brand-logo").addEventListener("click", (event) => {
        event.preventDefault();
        onHome();
    });

    document.getElementById("topbar-quiz-btn")?.addEventListener("click", onQuiz);
}
