import { setHeartState } from "../heart-button/heart-button.js";

function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export function setupPlayerBar({ onTogglePlay, onPrevious, onNext, onOpen, onMinimize, onToggleSaved }) {
    document.getElementById("main-play-toggle").addEventListener("click", onTogglePlay);
    document.getElementById("prev-btn").addEventListener("click", onPrevious);
    document.getElementById("next-btn").addEventListener("click", onNext);
    document.getElementById("reopen-embed-btn").addEventListener("click", () => {
        const button = document.getElementById("reopen-embed-btn");
        if (button.dataset.action === "minimize") {
            onMinimize();
        } else {
            onOpen();
        }
    });
    document.getElementById("now-playing").addEventListener("click", onOpen);
    document.getElementById("bar-heart").addEventListener("click", onToggleSaved);
}

export function showNowPlaying(ep) {
    document.getElementById("player-title").textContent = ep.title;
    document.getElementById("player-speaker").textContent = ep.speaker;

    const cover = document.createElement("img");
    cover.src = ep.cover;
    cover.alt = "";
    document.getElementById("mini-cover").replaceChildren(cover);

    document.getElementById("reopen-embed-btn").disabled = false;
    document.body.classList.add("has-player");
}

export function setPlayerViewAction(isEpisodeOpen) {
    const button = document.getElementById("reopen-embed-btn");
    button.textContent = isEpisodeOpen ? "Minimize" : "Open Player";
    button.dataset.action = isEpisodeOpen ? "minimize" : "open";
    button.setAttribute("aria-label", isEpisodeOpen ? "Minimize episode view" : "Open episode player");
    button.title = isEpisodeOpen ? "Minimize episode view" : "Open episode player";
}

export function setPlayingUI(isPlaying) {
    const button = document.getElementById("main-play-toggle");
    button.querySelector(".icon").textContent = isPlaying ? "pause" : "play_arrow";
    button.title = isPlaying ? "Pause" : "Play";
    button.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
}

export function updateProgress(currentSec, durationSec) {
    const clamped = Math.min(currentSec, durationSec || currentSec);
    const percent = durationSec > 0 ? (clamped / durationSec) * 100 : 0;

    document.querySelector(".progress-wrap span:first-child").textContent = formatTime(clamped);
    document.getElementById("player-duration").textContent = formatTime(durationSec);
    document.querySelector(".progress-fill").style.width = `${percent}%`;
}

export function setPlayerBarSaved(saved) {
    setHeartState(document.getElementById("bar-heart"), saved);
}
