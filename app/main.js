// starts the app and connects the components to each other.
// components never import one another's state; they report events here.
// the router owns the URL, the store owns the data, this file wires them.
import { loadIncludes } from "./loader.js";
import { episodesData } from "../data/episodes.js";
import { isAllowedUser, signOutUser, watchAuth } from "../services/firebase.js";
import { initPlayer, loadYouTubeApi, playEpisode, togglePlayer, playerIsPlaying } from "../services/player.js";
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
import { setupHomeView, showResults, showLibrary, animateResults } from "../views/home/home.js";
import { setupSearchView, showSearchResults } from "../views/search/search.js";
import { setupQuizView, showQuizView, hideQuizView, isQuizNavigationLocked } from "../views/quiz/quiz.js";
import {
    getVideoContainer,
    hideEpisodeView,
    isEpisodeViewOpen,
    renderEpisodeView,
    scrollEpisodeToTop,
    setEpisodeViewSaved,
    showEpisodeView,
    setupEpisodeView
} from "../views/episode/episode.js";
import { setState, getState } from "./store.js";
import { addRoute, navigate, start as startRouter } from "./router.js";

// ---------- helpers ----------

function episodeIndexFromId(id) {
    return episodesData.findIndex((ep) => ep.id === id);
}

function currentIndex() {
    const ep = getState().currentEpisode;
    return ep ? episodesData.indexOf(ep) : -1;
}

// ---------- playback ----------

// loads an episode into the player and view, without opening or closing the view.
function loadEpisodeByIndex(index) {
    if (index === -1) return;
    const ep = episodesData[index];
    const viewOpen = isEpisodeViewOpen();

    // don't restart the same episode: just sync UI and hash
    if (getState().currentEpisode === ep) {
        if (viewOpen) {
            navigate(`#/episode/${ep.id}`);
        }
        if (viewOpen) scrollEpisodeToTop();
        syncHeartButtons();
        return;
    }

    setState({ currentEpisode: ep });

    if (viewOpen) {
        navigate(`#/episode/${ep.id}`);
    }

    renderEpisodeView(ep);
    if (viewOpen) scrollEpisodeToTop();

    showNowPlaying(ep);
    updateProgress(0, ep.durationSeconds);
    syncHeartButtons();
    playEpisode(ep);
}

function togglePlayback() {
    const idx = currentIndex();
    if (idx === -1) {
        loadEpisodeByIndex(0);
        return;
    }
    togglePlayer();
    // sync the play/pause icon immediately, without waiting for the YouTube event
    setPlayingUI(playerIsPlaying());
}

// continue with the next episode, stop after the last one
function playNextAfterEnd() {
    const idx = currentIndex();
    if (idx < episodesData.length - 1) {
        loadEpisodeByIndex(idx + 1);
    }
}

// ---------- opening and closing the episode page ----------

function selectEpisode(ep) {
    openEpisode(episodesData.indexOf(ep));
}

// opening the episode that is already loaded does not restart it
function openEpisode(index) {
    if (index === -1) return;
    if (index !== currentIndex()) loadEpisodeByIndex(index);

    if (!isEpisodeViewOpen()) {
        // the hash entry lets the phone's back button close the page
        navigate(`#/episode/${episodesData[index].id}`);
    }
}

function closeEpisodeView() {
    if (!isEpisodeViewOpen()) return;
    hideEpisodeView();
    // the video container stays inside the episode view; we only hide the view
    // so the YouTube iframe never leaves the DOM and audio keeps playing.
    if (location.hash.startsWith("#/episode")) {
        navigate("#/");
    }
}

// when the browser's back/forward changes the hash, the router dispatches.
// no separate popstate handler is needed: hash navigation fires hashchange.

// ---------- library and sharing ----------

function syncHeartButtons() {
    const saved = getState().savedEpisodes;
    const ep = getState().currentEpisode;
    const savedBool = ep ? saved.includes(ep) : false;
    setEpisodeViewSaved(savedBool);
    setPlayerBarSaved(savedBool);
}

function toggleCurrentSaved() {
    const ep = getState().currentEpisode;
    if (!ep) return;

    const saved = [...getState().savedEpisodes];
    if (saved.includes(ep)) {
        setState({ savedEpisodes: saved.filter((item) => item !== ep) });
        showToast("Removed from Your Library");
    } else {
        setState({ savedEpisodes: [...saved, ep] });
        showToast("Added to Your Library");
    }

    renderSavedList(getState().savedEpisodes, (member) => {
        const idx = episodesData.findIndex((e) => e.id === member.episodeId);
        openEpisode(idx);
    });
    syncHeartButtons();
}

async function shareEpisode() {
    const ep = getState().currentEpisode;
    if (!ep) return;

    const link = `${location.origin}${location.pathname}#/episode/${ep.id}`;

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
    setState({ searchQuery: "" });
    resetSearchBox();
    showResults();
    animateResults();
}

function search(query) {
    closeEpisodeView();
    setState({ searchQuery: query });
    showSearchResults(query);
    navigate("#/search");
}

function goHome() {
    closeEpisodeView();
    resetHome();
    setActiveTab("home");
    navigate("#/");
}

function selectTab(view) {
    closeEpisodeView();
    if (view === "home") {
        navigate("#/");
    } else if (view === "search") {
        navigate("#/search");
    } else if (view === "library") {
        navigate("#/library");
    }
}

// ---------- startup ----------

// Keep the quiz route active until the results screen has been reached.
function blockRouteWhileQuizIsActive() {
    if (!isQuizNavigationLocked()) return false;
    if (location.hash !== "#/quiz") navigate("#/quiz");
    return true;
}

// runs once, after every html file has been included
function setupComponents() {
    setupTopbar({ onHome: goHome, onQuiz: () => navigate("#/quiz") });
    setupSearchBox({ onSearch: search, onClear: resetHome });
    setupProfileMenu({ onLogout: signOutUser });
    setupTabbar({ onSelect: selectTab });

    setupHomeView({
        onSelectEpisode: selectEpisode,
        onSelectMember: (member) => openEpisode(episodesData.findIndex((ep) => ep.id === member.episodeId)),
        onShowAll: resetHome
    });

    setupSearchView({
        onSelectEpisode: selectEpisode,
        onSelectMember: (member) => openEpisode(episodesData.findIndex((ep) => ep.id === member.episodeId)),
    });

    setupQuizView({
        onClose: () => navigate("#/")
    });

    setupEpisodeView({
        onBack: closeEpisodeView,
        onToggleSaved: toggleCurrentSaved,
        onShare: shareEpisode,
        onSelectEpisode: (ep) => loadEpisodeByIndex(episodesData.indexOf(ep))
    });

    setupPlayerBar({
        onTogglePlay: togglePlayback,
        onPrevious: () => loadEpisodeByIndex((currentIndex() - 1 + episodesData.length) % episodesData.length),
        onNext: () => loadEpisodeByIndex((currentIndex() + 1) % episodesData.length),
        onOpen: () => openEpisode(currentIndex()),
        onToggleSaved: toggleCurrentSaved
    });

    initPlayer({
        container: getVideoContainer(),
        onPlayingChange: (isPlaying) => {
            setState({ isPlaying });
            setPlayingUI(isPlaying);
        },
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
        location.hash = pending;
    } catch {
        // nothing to restore
    }
}

function initApp() {
    addRoute("/", () => {
        if (blockRouteWhileQuizIsActive()) return;
        hideEpisodeView();
        hideQuizView();
        setActiveTab("home");
        resetHome();
    });

    addRoute("/search", () => {
        if (blockRouteWhileQuizIsActive()) return;
        hideEpisodeView();
        hideQuizView();
        setActiveTab("search");
        const query = getState().searchQuery || "";
        showSearchResults(query);
        focusSearchBox();
    });

    addRoute("/library", () => {
        if (blockRouteWhileQuizIsActive()) return;
        hideEpisodeView();
        hideQuizView();
        setActiveTab("library");
        showLibrary();
    });

    addRoute("/quiz", () => {
        hideEpisodeView();
        showQuizView();
    });

    addRoute("/episode/:id", (params) => {
        if (blockRouteWhileQuizIsActive()) return;
        hideQuizView();
        const idx = episodeIndexFromId(params.id);
        if (idx === -1) {
            navigate("#/");
            return;
        }
        if (idx !== currentIndex()) loadEpisodeByIndex(idx);
        showEpisodeView();
    });

    loadYouTubeApi();
    restorePendingHash();
    startRouter();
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
