// starts the app and connects the components to each other.
// components never import one another's state; they report events here.
import { loadIncludes } from "./loader.js";
import { episodesData } from "../data/episodes.js";
import { isAllowedUser, signOutUser, watchAuth } from "../services/firebase.js";
import { initPlayer, loadYouTubeApi, playEpisode, togglePlayer } from "../services/player.js";
import { setupTopbar } from "../components/topbar/topbar.js";
import { focusSearchBox, resetSearchBox, setupSearchBox } from "../components/search-box/search-box.js";
import { closeProfileMenu, renderProfile, setupProfileMenu } from "../components/profile-menu/profile-menu.js";
import { renderSavedList } from "../components/sidebar/sidebar.js";
import {
    setPlayerBarSaved,
    setPlayingUI,
    setupPlayerBar,
    showNowPlaying,
    updateProgress
} from "../components/player-bar/player-bar.js";
import { setActiveTab, setupTabbar } from "../components/tabbar/tabbar.js";
import { showToast } from "../components/toast/toast.js";
import { animateResults, setupHomeView, showResults } from "../views/home/home.js";
import {
    getVideoContainer,
    hideEpisodeView,
    isEpisodeViewOpen,
    renderEpisodeView,
    scrollEpisodeToTop,
    setEpisodeViewSaved,
    setupEpisodeView,
    showEpisodeView
} from "../views/episode/episode.js";

let currentIndex = -1;
let savedEpisodes = [];

// ---------- episodes and playback ----------

function episodeIndexFromHash() {
    const id = new URLSearchParams(location.hash.slice(1)).get("episode");
    return episodesData.findIndex((ep) => ep.id === id);
}

// switches the episode everywhere without opening or closing the view
function loadEpisode(index) {
    currentIndex = index;
    const ep = episodesData[index];
    const viewOpen = isEpisodeViewOpen();

    if (viewOpen) {
        history.replaceState({ view: "episode" }, "", `#episode=${ep.id}`);
    }

    renderEpisodeView(ep);
    if (viewOpen) scrollEpisodeToTop();

    showNowPlaying(ep);
    updateProgress(0, ep.durationSeconds);
    syncHeartButtons();
    playEpisode(ep);
}

function togglePlayback() {
    if (currentIndex === -1) {
        openEpisode(0);
        return;
    }
    togglePlayer();
}

// continue with the next episode, stop after the last one
function playNextAfterEnd() {
    if (currentIndex < episodesData.length - 1) {
        loadEpisode(currentIndex + 1);
    }
}

// ---------- opening and closing the episode page ----------

function selectEpisode(ep) {
    openEpisode(episodesData.indexOf(ep));
}

// opening the episode that is already loaded does not restart it
function openEpisode(index) {
    if (index === -1) return;
    if (index !== currentIndex) loadEpisode(index);

    if (!isEpisodeViewOpen()) {
        // the history entry lets the phone's back button close the page
        history.pushState({ view: "episode" }, "", `#episode=${episodesData[index].id}`);
        showEpisodeView();
    }
}

function closeEpisodeView() {
    if (!isEpisodeViewOpen()) return;
    hideEpisodeView();
    if (history.state && history.state.view === "episode") history.back();
}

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

// a shared link (index.html#episode=ep3) opens that episode on load
function openFromHash() {
    const idx = episodeIndexFromHash();
    if (idx === -1) return;

    // clean entry underneath, so back closes the view instead of leaving the app
    history.replaceState(null, "", location.pathname + location.search);
    openEpisode(idx);
}

// ---------- library and sharing ----------

function syncHeartButtons() {
    const saved = savedEpisodes.includes(episodesData[currentIndex]);
    setEpisodeViewSaved(saved);
    setPlayerBarSaved(saved);
}

function toggleCurrentSaved() {
    const ep = episodesData[currentIndex];
    if (!ep) return;

    if (savedEpisodes.includes(ep)) {
        savedEpisodes = savedEpisodes.filter((item) => item !== ep);
        showToast("Removed from Your Library");
    } else {
        savedEpisodes.push(ep);
        showToast("Added to Your Library");
    }

    renderSavedList(savedEpisodes, selectEpisode);
    syncHeartButtons();
}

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

// ---------- navigation and search ----------

function resetHome() {
    resetSearchBox();
    showResults();
    animateResults();
}

function search(query) {
    closeEpisodeView();
    showResults(query);
    animateResults();
}

function goHome() {
    closeEpisodeView();
    resetHome();
    setActiveTab("home");
}

function selectTab(view) {
    closeEpisodeView();
    if (view === "home") resetHome();
    setActiveTab(view);
    if (view === "search") focusSearchBox();
}

// ---------- startup ----------

// runs once, after every html file has been included
function setupComponents() {
    setupTopbar({ onHome: goHome });
    setupSearchBox({ onSearch: search, onClear: resetHome });
    setupProfileMenu({ onLogout: signOutUser });
    setupTabbar({ onSelect: selectTab });

    setupHomeView({
        onSelectEpisode: selectEpisode,
        onSelectMember: (member) => openEpisode(episodesData.findIndex((ep) => ep.id === member.episodeId)),
        onShowAll: resetHome
    });

    setupEpisodeView({
        onBack: closeEpisodeView,
        onToggleSaved: toggleCurrentSaved,
        onShare: shareEpisode,
        onSelectEpisode: (ep) => loadEpisode(episodesData.indexOf(ep))
    });

    setupPlayerBar({
        onTogglePlay: togglePlayback,
        onPrevious: () => loadEpisode((currentIndex - 1 + episodesData.length) % episodesData.length),
        onNext: () => loadEpisode((currentIndex + 1) % episodesData.length),
        onOpen: () => openEpisode(currentIndex),
        onToggleSaved: toggleCurrentSaved
    });

    initPlayer({
        container: getVideoContainer(),
        onPlayingChange: setPlayingUI,
        onProgress: updateProgress,
        onEnded: playNextAfterEnd
    });

    // escape closes the profile menu first, then the episode view
    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        if (!closeProfileMenu()) closeEpisodeView();
    });
}

const PENDING_HASH_KEY = "justify:pending-hash";

// a shared link opened while logged out survives the login redirect
function stashPendingHash() {
    try {
        if (location.hash) sessionStorage.setItem(PENDING_HASH_KEY, location.hash);
    } catch {
        // storage can be unavailable in private mode
    }
}

function restorePendingHash() {
    try {
        const pending = sessionStorage.getItem(PENDING_HASH_KEY);
        if (!pending) return;
        sessionStorage.removeItem(PENDING_HASH_KEY);
        history.replaceState(null, "", location.pathname + location.search + pending);
    } catch {
        // nothing to restore
    }
}

function initApp() {
    showResults();

    // fetch the player script early so the first tap feels instant
    loadYouTubeApi();

    restorePendingHash();
    openFromHash();
}

function showLoadError(error) {
    console.error("Startup failed:", error);
    document.body.textContent = "Part of the page couldn't load. Check your connection and reload.";
    document.documentElement.classList.remove("auth-pending");
}

// load the page pieces while sign-in is being checked
const pageReady = loadIncludes().then(setupComponents);
pageReady.catch(showLoadError);

let appStarted = false;

// only a signed-in, verified @cvsu.edu.ph account may see the app
watchAuth(async (user) => {
    if (!user) {
        stashPendingHash();
        window.location.replace("login.html");
        return;
    }

    if (!isAllowedUser(user)) {
        // signing out fires this watcher again with user = null, which redirects
        await signOutUser();
        return;
    }

    try {
        await pageReady;
    } catch {
        return; // already reported above
    }

    renderProfile(user);

    if (!appStarted) {
        appStarted = true;
        initApp();
    }

    document.getElementById("auth-timeout")?.remove();
    document.documentElement.classList.remove("auth-pending");
});
