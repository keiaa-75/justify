import { isAllowedUser, signOutUser, watchAuth } from "./firebase.js";

// =========================================================
// 1. Podcast Ep and Group Member Data
// The video id is taken from the last part of embedUrl,
// so replace the placeholder links with each episode's real YouTube embed link.
// =========================================================
const episodesData = [
    {
        id: "ep1",
        title: "What is Justice and Fairness?",
        speaker: "Episode 1",
        durationSeconds: 765, // 12:45
        cover: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=500&q=80",
        description: "Exploring procedural fairness and equal protection under the law.",
        embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        id: "ep2",
        title: "Principles of Justice",
        speaker: "Episode 2",
        durationSeconds: 920, // 15:20
        cover: "https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=500&q=80",
        description: "Free expression, press freedom, and core principles of justice.",
        embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        id: "ep3",
        title: "Three Kinds of Justice",
        speaker: "Episode 3",
        durationSeconds: 1090, // 18:10
        cover: "https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=500&q=80",
        description: "Distributive, procedural, and retributive justice compared.",
        embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        id: "ep4",
        title: "Distributive Justice",
        speaker: "Episode 4",
        durationSeconds: 845, // 14:05
        cover: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=500&q=80",
        description: "Fair allocation of rights, resources, and opportunities.",
        embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        id: "ep5",
        title: "Restorative Justice in Practice",
        speaker: "Episode 5",
        durationSeconds: 990, // 16:30
        cover: "https://images.unsplash.com/photo-1479142506502-19b3a3b7ff33?auto=format&fit=crop&w=500&q=80",
        description: "Rehabilitation and community healing in modern justice systems.",
        embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
    },
    {
        id: "ep6",
        title: "Fair Trial & Legal Aid Access",
        speaker: "Episode 6",
        durationSeconds: 830, // 13:50
        cover: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=500&q=80",
        description: "Why accessible counsel matters for every citizen.",
        embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
    }
];

const membersData = [
    {
        id: "m1",
        name: "Member 1",
        role: "Host",
        episodeId: "ep1",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m2",
        name: "Member 2",
        role: "Host",
        episodeId: "ep2",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m3",
        name: "Member 3",
        role: "Host",
        episodeId: "ep3",
        avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m4",
        name: "Member 4",
        role: "Host",
        episodeId: "ep4",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m5",
        name: "Member 5",
        role: "Host",
        episodeId: "ep5",
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m6",
        name: "Member 6",
        role: "Host",
        episodeId: "ep6",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    }
];

// =========================================================
// 2. State and DOM References
// =========================================================
let currentIndex = -1;
let savedEpisodes = [];

const episodesGrid = document.getElementById("episodes-grid");
const membersGrid = document.getElementById("members-grid");
const episodesPrevBtn = document.getElementById("episodes-prev");
const membersPrevBtn = document.getElementById("members-prev");
const searchInput = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search");

const episodeView = document.getElementById("episode-view");
const evVideo = document.getElementById("ev-video");
const evHeart = document.getElementById("ev-heart");
const barHeart = document.getElementById("bar-heart");
const playToggle = document.getElementById("main-play-toggle");
const toastEl = document.getElementById("toast");

// =========================================================
// 3. Helpers
// =========================================================
function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

// 765 -> "13 min", 3720 -> "1 hr 2 min"
function formatLongDuration(totalSec) {
    const totalMin = Math.max(1, Math.round(totalSec / 60));
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;

    if (hours === 0) return `${mins} min`;
    return mins === 0 ? `${hours} hr` : `${hours} hr ${mins} min`;
}

// embedUrl looks like https://www.youtube.com/embed/<videoId>
function videoIdOf(ep) {
    return new URL(ep.embedUrl).pathname.split("/").filter(Boolean).pop();
}

function episodeIndexFromHash() {
    const id = new URLSearchParams(location.hash.slice(1)).get("episode");
    return episodesData.findIndex((ep) => ep.id === id);
}

// =========================================================
// 4. Render Carousel Cards
// =========================================================
function renderEpisodes(list) {
    episodesGrid.innerHTML = "";
    const noMsg = document.getElementById("no-episodes-msg");

    if (list.length === 0) {
        noMsg.classList.remove("hidden");
        return;
    }
    noMsg.classList.add("hidden");

    list.forEach((ep) => {
        const card = document.createElement("div");
        card.className = "media-card";
        card.innerHTML = `
            <div class="cover-wrapper">
                <img src="${ep.cover}" alt="${ep.title}" />
                <button type="button" class="hover-play-btn" title="Play Episode">
                    <i class="fa-solid fa-play"></i>
                </button>
            </div>
            <div class="card-title" title="${ep.title}">${ep.title}</div>
            <div class="card-subtitle">${ep.speaker}</div>
        `;

        card.addEventListener("click", () => {
            openEpisode(episodesData.findIndex((item) => item.id === ep.id));
        });
        episodesGrid.appendChild(card);
    });

    syncArrowVisibility(episodesGrid, episodesPrevBtn);
}

function renderMembers(list) {
    membersGrid.innerHTML = "";
    const noMsg = document.getElementById("no-members-msg");

    if (list.length === 0) {
        noMsg.classList.remove("hidden");
        return;
    }
    noMsg.classList.add("hidden");

    list.forEach((member) => {
        const card = document.createElement("div");
        card.className = "media-card member-card";
        card.innerHTML = `
            <div class="cover-wrapper">
                <img src="${member.avatar}" alt="${member.name}" />
            </div>
            <div class="card-title" title="${member.name}">${member.name}</div>
            <div class="card-subtitle">${member.role}</div>
        `;

        card.addEventListener("click", () => {
            const idx = episodesData.findIndex((e) => e.id === member.episodeId);
            if (idx !== -1) openEpisode(idx);
        });
        membersGrid.appendChild(card);
    });

    syncArrowVisibility(membersGrid, membersPrevBtn);
}

// =========================================================
// 5. Carousel Scroll Arrows (Only show left once Scrolled)
// =========================================================
const SCROLL_STEP = 480;

function syncArrowVisibility(track, prevBtn) {
    if (track.scrollLeft > 5) {
        prevBtn.classList.add("visible");
    } else {
        prevBtn.classList.remove("visible");
    }
}

episodesGrid.addEventListener("scroll", () => syncArrowVisibility(episodesGrid, episodesPrevBtn));
membersGrid.addEventListener("scroll", () => syncArrowVisibility(membersGrid, membersPrevBtn));

episodesPrevBtn.addEventListener("click", () => {
    episodesGrid.scrollBy({ left: -SCROLL_STEP, behavior: "smooth" });
});

document.getElementById("episodes-next").addEventListener("click", () => {
    episodesGrid.scrollBy({ left: SCROLL_STEP, behavior: "smooth" });
});

membersPrevBtn.addEventListener("click", () => {
    membersGrid.scrollBy({ left: -SCROLL_STEP, behavior: "smooth" });
});

document.getElementById("members-next").addEventListener("click", () => {
    membersGrid.scrollBy({ left: SCROLL_STEP, behavior: "smooth" });
});

// =========================================================
// 6. Working Search Bar (Will add Animation soon)
// =========================================================
searchInput.addEventListener("input", (e) => {
    const query = e.target.value.trim().toLowerCase();
    clearSearchBtn.classList.toggle("hidden", query.length === 0);

    const filteredEpisodes = episodesData.filter(
        (ep) =>
            ep.title.toLowerCase().includes(query) ||
            ep.speaker.toLowerCase().includes(query)
    );

    const filteredMembers = membersData.filter(
        (m) =>
            m.name.toLowerCase().includes(query) ||
            m.role.toLowerCase().includes(query)
    );

    renderEpisodes(filteredEpisodes);
    renderMembers(filteredMembers);
});

function resetView() {
    searchInput.value = "";
    clearSearchBtn.classList.add("hidden");
    renderEpisodes(episodesData);
    renderMembers(membersData);
}

clearSearchBtn.addEventListener("click", resetView);
document.getElementById("reset-home-btn").addEventListener("click", resetView);
document.getElementById("show-all-episodes").addEventListener("click", resetView);
document.getElementById("show-all-members").addEventListener("click", resetView);

// =========================================================
// 7. Player (YouTube IFrame API)
// One player lives inside the episode view for the whole session.
// Hiding the view never touches it, so audio keeps playing.
// =========================================================
const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 };

let player = null;
let playerReady = false;
let queuedVideoId = null;
let progressPoll = null;
let apiPromise = null;

function loadYouTubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;

    apiPromise = new Promise((resolve) => {
        window.onYouTubeIframeAPIReady = () => resolve(window.YT);

        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.addEventListener("error", () => {
            // Allow a later tap to try again (e.g. after reconnecting)
            tag.remove();
            apiPromise = null;
            resolve(null);
        });
        document.head.appendChild(tag);
    });

    return apiPromise;
}

function showVideoError() {
    const message = document.createElement("p");
    message.className = "ev-video-error";
    message.textContent = "The video player couldn't load. Check your connection and try again.";
    evVideo.replaceChildren(message);
}

async function playVideo(ep) {
    const videoId = videoIdOf(ep);
    const YT = await loadYouTubeApi();

    if (!YT) {
        showVideoError();
        return;
    }

    // Another episode was chosen while the API was loading: that request wins
    if (episodesData[currentIndex] !== ep) return;

    if (player) {
        if (playerReady) {
            player.loadVideoById(videoId);
        } else {
            queuedVideoId = videoId;
        }
        return;
    }

    const mount = document.createElement("div");
    evVideo.replaceChildren(mount);

    player = new YT.Player(mount, {
        videoId,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
            onReady: handlePlayerReady,
            onStateChange: handlePlayerStateChange
        }
    });
}

function handlePlayerReady() {
    playerReady = true;
    if (queuedVideoId) {
        player.loadVideoById(queuedVideoId);
        queuedVideoId = null;
    }
}

function handlePlayerStateChange(event) {
    const state = event.data;

    setPlayingUI(state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING);

    if (state === YT_STATE.PLAYING) {
        startProgressPoll();
    } else {
        stopProgressPoll();
        syncProgress();
    }

    // Queue behaviour: continue with the next episode, stop after the last one
    if (state === YT_STATE.ENDED && currentIndex < episodesData.length - 1) {
        loadEpisode(currentIndex + 1);
    }
}

function setPlayingUI(isPlaying) {
    playToggle.querySelector("i").className = isPlaying ? "fa-solid fa-pause" : "fa-solid fa-play";
    playToggle.title = isPlaying ? "Pause" : "Play";
    playToggle.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
}

function startProgressPoll() {
    stopProgressPoll();
    progressPoll = setInterval(syncProgress, 500);
    syncProgress();
}

function stopProgressPoll() {
    clearInterval(progressPoll);
    progressPoll = null;
}

function syncProgress() {
    if (!playerReady || currentIndex === -1) return;
    const duration = player.getDuration() || episodesData[currentIndex].durationSeconds;
    updateProgress(player.getCurrentTime() || 0, duration);
}

function updateProgress(currentSec, durationSec) {
    const currentTimeEl = document.querySelector(".progress-wrap span:first-child");
    const totalTimeEl = document.getElementById("player-duration");
    const fillEl = document.querySelector(".progress-fill");

    const clamped = Math.min(currentSec, durationSec || currentSec);
    const percent = durationSec > 0 ? (clamped / durationSec) * 100 : 0;

    currentTimeEl.textContent = formatTime(clamped);
    totalTimeEl.textContent = formatTime(durationSec);
    fillEl.style.width = `${percent}%`;
}

function togglePlayback() {
    if (currentIndex === -1) {
        openEpisode(0);
        return;
    }
    if (!playerReady) return;

    if (player.getPlayerState() === YT_STATE.PLAYING) {
        player.pauseVideo();
    } else {
        player.playVideo();
    }
}

// Switches the episode everywhere (view, bar, video) without opening or closing the view
function loadEpisode(index) {
    currentIndex = index;
    const ep = episodesData[index];

    // Keep the address in sync if the view is open (e.g. when an episode auto-advances)
    if (viewOpen) {
        history.replaceState({ view: "episode" }, "", `#episode=${ep.id}`);
    }

    renderEpisodeView(ep);

    document.getElementById("player-title").textContent = ep.title;
    document.getElementById("player-speaker").textContent = ep.speaker;
    document.getElementById("mini-cover").innerHTML = `<img src="${ep.cover}" alt="" />`;
    document.getElementById("reopen-embed-btn").disabled = false;
    document.body.classList.add("has-player");

    updateProgress(0, ep.durationSeconds);
    syncHeartButtons();
    playVideo(ep);
}

document.getElementById("main-play-toggle").addEventListener("click", togglePlayback);

document.getElementById("next-btn").addEventListener("click", () => {
    loadEpisode((currentIndex + 1) % episodesData.length);
});

document.getElementById("prev-btn").addEventListener("click", () => {
    loadEpisode((currentIndex - 1 + episodesData.length) % episodesData.length);
});

// =========================================================
// 8. Episode View (page on phones, dialog on desktop)
// =========================================================
const desktopQuery = window.matchMedia("(min-width: 721px)");
let viewOpen = false;
let lastFocused = null;

function renderEpisodeView(ep) {
    document.getElementById("ev-title").textContent = ep.title;
    document.getElementById("ev-desc").textContent = ep.description;
    document.getElementById("ev-meta").textContent = `${ep.speaker} • ${formatLongDuration(ep.durationSeconds)}`;
    renderNextList();
    episodeView.scrollTop = 0;
}

// Every other episode, starting with the one after the current one
function renderNextList() {
    const list = document.getElementById("ev-next");
    list.textContent = "";

    for (let step = 1; step < episodesData.length; step++) {
        const ep = episodesData[(currentIndex + step) % episodesData.length];

        const item = document.createElement("button");
        item.type = "button";
        item.className = "next-item";

        const img = document.createElement("img");
        img.src = ep.cover;
        img.alt = "";
        img.loading = "lazy";

        const text = document.createElement("span");
        text.className = "next-item-text";

        const title = document.createElement("span");
        title.className = "next-item-title";
        title.textContent = ep.title;

        const sub = document.createElement("span");
        sub.className = "next-item-sub";
        sub.textContent = ep.speaker;

        text.append(title, sub);
        item.append(img, text);
        item.addEventListener("click", () => loadEpisode(episodesData.indexOf(ep)));
        list.appendChild(item);
    }
}

function showEpisodeView() {
    if (viewOpen) return;
    viewOpen = true;
    lastFocused = document.activeElement;
    episodeView.classList.remove("is-away");
    document.body.classList.add("episode-open");
    document.getElementById("ev-back").focus({ preventScroll: true });
}

function hideEpisodeView() {
    if (!viewOpen) return;
    viewOpen = false;
    episodeView.classList.add("is-away");
    document.body.classList.remove("episode-open");

    if (lastFocused && document.contains(lastFocused)) {
        lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
}

// Opens an episode and shows its view. Opening the one that is already loaded does not restart it.
function openEpisode(index) {
    if (index === -1) return;
    if (index !== currentIndex) loadEpisode(index);

    if (!viewOpen) {
        // A history entry lets the phone's Back button close the page instead of leaving the site
        history.pushState({ view: "episode" }, "", `#episode=${episodesData[index].id}`);
        showEpisodeView();
    }
}

function closeEpisodeView() {
    if (!viewOpen) return;
    hideEpisodeView();
    if (history.state && history.state.view === "episode") history.back();
}

// Back/Forward buttons
window.addEventListener("popstate", () => {
    if (history.state && history.state.view === "episode") {
        const idx = episodeIndexFromHash();
        if (idx === -1) return;
        if (idx !== currentIndex) loadEpisode(idx);
        showEpisodeView();
    } else {
        hideEpisodeView();
    }
});

// A shared link (index.html#episode=ep3) opens that episode on load
function openFromHash() {
    const idx = episodeIndexFromHash();
    if (idx === -1) return;

    // Clean entry underneath, so Back closes the view instead of leaving the app
    history.replaceState(null, "", location.pathname + location.search);
    openEpisode(idx);
}

document.getElementById("ev-back").addEventListener("click", closeEpisodeView);
document.getElementById("reopen-embed-btn").addEventListener("click", () => openEpisode(currentIndex));
document.getElementById("now-playing").addEventListener("click", () => openEpisode(currentIndex));

// Clicking the dimmed backdrop closes the dialog (desktop only; on phones the view is a full page)
episodeView.addEventListener("click", (event) => {
    if (event.target === episodeView && desktopQuery.matches) closeEpisodeView();
});

// ---------- Toast ----------
let toastTimer = null;

function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

// ---------- Save (heart) ----------
function isSaved(ep) {
    return savedEpisodes.some((item) => item.id === ep.id);
}

function syncHeartButtons() {
    const ep = episodesData[currentIndex];
    const saved = ep ? isSaved(ep) : false;

    [evHeart, barHeart].forEach((btn) => {
        btn.classList.toggle("is-saved", saved);
        btn.setAttribute("aria-pressed", String(saved));
        btn.setAttribute("aria-label", saved ? "Remove from Your Library" : "Save to Your Library");
        btn.querySelector("i").className = saved ? "fa-solid fa-heart" : "fa-regular fa-heart";
    });
}

function toggleCurrentSaved() {
    const ep = episodesData[currentIndex];
    if (!ep) return;

    const existing = savedEpisodes.findIndex((item) => item.id === ep.id);
    if (existing === -1) {
        savedEpisodes.push(ep);
        showToast("Added to Your Library");
    } else {
        savedEpisodes.splice(existing, 1);
        showToast("Removed from Your Library");
    }

    renderSavedList();
    syncHeartButtons();
}

evHeart.addEventListener("click", toggleCurrentSaved);
barHeart.addEventListener("click", toggleCurrentSaved);

// ---------- Share ----------
async function shareEpisode() {
    const ep = episodesData[currentIndex];
    if (!ep) return;

    const link = `${location.origin}${location.pathname}#episode=${ep.id}`;

    try {
        await navigator.clipboard.writeText(link);
        showToast("Link copied to clipboard");
    } catch (error) {
        console.error("Copy failed:", error);
        showToast("Couldn't copy the link");
    }
}

document.getElementById("ev-share").addEventListener("click", shareEpisode);

// =========================================================
// 9. Library (saved episodes)
// =========================================================
function renderSavedList() {
    const listEl = document.getElementById("saved-list");
    listEl.innerHTML = "";
    savedEpisodes.forEach((ep) => {
        const div = document.createElement("div");
        div.className = "saved-item";
        div.textContent = ep.title;
        div.addEventListener("click", () => {
            openEpisode(episodesData.findIndex((item) => item.id === ep.id));
        });
        listEl.appendChild(div);
    });
}

// =========================================================
// 10. Mobile Tab Bar (Home / Search / Your Library)
// =========================================================
const tabButtons = document.querySelectorAll(".tabbar .tab");

// CSS reads body[data-view] to decide what a phone shows (no effect on desktop)
function setView(view) {
    document.body.dataset.view = view;

    tabButtons.forEach((tab) => {
        const isActive = tab.dataset.view === view;
        tab.classList.toggle("active", isActive);
        if (isActive) {
            tab.setAttribute("aria-current", "page");
        } else {
            tab.removeAttribute("aria-current");
        }
    });
}

tabButtons.forEach((tab) => {
    tab.addEventListener("click", () => {
        const view = tab.dataset.view;

        closeEpisodeView();
        if (view === "home") resetView();
        setView(view);
        if (view === "search") searchInput.focus();
    });
});

// =========================================================
// 11. Profile Menu (dropdown on desktop, full screen on phones)
// =========================================================
const profileBtn = document.getElementById("profile-btn");
const profileMenu = document.getElementById("profile-menu");
const logoutBtn = document.getElementById("logout-btn");

function isProfileMenuOpen() {
    return !profileMenu.classList.contains("hidden");
}

function setProfileMenu(open) {
    profileMenu.classList.toggle("hidden", !open);
    profileBtn.setAttribute("aria-expanded", String(open));
}

profileBtn.addEventListener("click", () => setProfileMenu(!isProfileMenuOpen()));

document.getElementById("profile-close").addEventListener("click", () => {
    setProfileMenu(false);
    profileBtn.focus();
});

document.addEventListener("click", (event) => {
    if (!isProfileMenuOpen()) return;
    if (profileMenu.contains(event.target) || profileBtn.contains(event.target)) return;
    setProfileMenu(false);
});

// Escape closes whichever layer is on top: the profile menu first, then the episode view
document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    if (isProfileMenuOpen()) {
        setProfileMenu(false);
        profileBtn.focus();
    } else if (viewOpen) {
        closeEpisodeView();
    }
});

logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    try {
        // The auth watcher below sends us to login.html once this completes.
        await signOutUser();
    } catch (error) {
        console.error("Sign-out failed:", error);
        logoutBtn.disabled = false;
    }
});

// Google serves profile photos sized by a "=s96-c" suffix; ask for the size we need
function sizedPhoto(url, size) {
    return url.replace(/=s\d+-c$/, `=s${size}-c`);
}

// Shows the Google photo, or the user's initial if there is no photo or it fails to load
function fillAvatar(container, user, size) {
    const initial = (user.displayName || user.email || "?").trim().charAt(0).toUpperCase();
    container.textContent = "";

    if (!user.photoURL) {
        container.textContent = initial;
        return;
    }

    const img = document.createElement("img");
    img.alt = "";
    // Google's image host can refuse requests that carry a referrer
    img.referrerPolicy = "no-referrer";
    img.src = sizedPhoto(user.photoURL, size);
    img.addEventListener("error", () => {
        container.textContent = initial;
    });
    container.appendChild(img);
}

function renderProfile(user) {
    const name = user.displayName || user.email;

    fillAvatar(document.getElementById("profile-avatar"), user, 96);
    fillAvatar(document.getElementById("menu-avatar"), user, 192);

    // textContent (not innerHTML) so a display name can never inject markup
    document.getElementById("menu-name").textContent = name;
    document.getElementById("menu-email").textContent = user.email;

    profileBtn.title = name;
    profileBtn.setAttribute("aria-label", `Account menu for ${name}`);
}

// =========================================================
// 12. Auth Gate and Startup
// =========================================================
const PENDING_HASH_KEY = "justify:pending-hash";
let appStarted = false;

// A shared link opened while logged out: remember the episode across the login redirect
function stashPendingHash() {
    try {
        if (location.hash) sessionStorage.setItem(PENDING_HASH_KEY, location.hash);
    } catch {
        // sessionStorage can be unavailable (private mode); the link just won't survive the login
    }
}

function restorePendingHash() {
    try {
        const pending = sessionStorage.getItem(PENDING_HASH_KEY);
        if (!pending) return;
        sessionStorage.removeItem(PENDING_HASH_KEY);
        history.replaceState(null, "", location.pathname + location.search + pending);
    } catch {
        // Same as above: nothing to restore
    }
}

function initApp() {
    renderEpisodes(episodesData);
    renderMembers(membersData);
    syncArrowVisibility(episodesGrid, episodesPrevBtn);
    syncArrowVisibility(membersGrid, membersPrevBtn);

    // Start fetching the player script now so the first tap feels instant
    loadYouTubeApi();

    restorePendingHash();
    openFromHash();
}

// Only a signed-in, verified @cvsu.edu.ph account may see the app.
watchAuth(async (user) => {
    if (!user) {
        stashPendingHash();
        window.location.replace("login.html");
        return;
    }

    if (!isAllowedUser(user)) {
        // Signing out fires this watcher again with user = null, which redirects.
        await signOutUser();
        return;
    }

    renderProfile(user);

    if (!appStarted) {
        appStarted = true;
        initApp();
    }

    document.getElementById("auth-timeout")?.remove();
    document.documentElement.classList.remove("auth-pending");
});