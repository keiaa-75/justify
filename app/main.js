// starts the app and connects the components to each other.
// components never import one another's state; they report events here.
// the router owns the URL, the store owns the data, this file wires them.
import { loadIncludes } from "./loader.js";
import { episodesData } from "../data/episodes.js";
import { membersData } from "../data/members.js";
import { figuresData } from "../data/figures.js";
import {
    isAllowedUser,
    signOutUser,
    watchAuth,
    fetchQuizSubmission,
    loadLibraryItems,
    saveLibraryItem,
    removeLibraryItem,
    migrateLegacyLibraryItems
} from "../services/firebase.js";
import { initPlayer, loadYouTubeApi, playEpisode, togglePlayer, playerIsPlaying } from "../services/player.js";
import { setupTopbar, setQuizButtonVisible } from "../components/topbar/topbar.js";
import { focusSearchBox, resetSearchBox, setupSearchBox } from "../components/search-box/search-box.js";
import { closeProfileMenu, renderProfile, setupProfileMenu } from "../components/profile-menu/profile-menu.js";
import { renderSavedList } from "../components/sidebar/sidebar.js";
import { resolveLibraryItem } from "../data/library-items.js";
import {
    setPlayerBarSaved,
    setPlayerViewAction,
    setPlayingUI,
    setupPlayerBar,
    showNowPlaying,
    updateProgress
} from "../components/player-bar/player-bar.js";
import { setActiveTab, setupTabbar } from "../components/tabbar/tabbar.js";
import { showToast } from "../components/toast/toast.js";
import { setupHomeView, showResults, animateResults } from "../views/home/home.js";
import { setupLibraryView, showLibraryView, renderLibraryView } from "../views/library/library.js";
import { setupSearchView, showSearchResults } from "../views/search/search.js";
import { setupCatalogView, showCatalog } from "../views/catalog/catalog.js";
import { setupProfileView, showProfile, refreshProfileFavoriteState } from "../views/profile/profile.js";
import { setupLeaderboardView, showLeaderboardView } from "../views/leaderboard/leaderboard.js";
import { setupFlashcardsView, showFlashcardsView, refreshFlashcardSavedState } from "../views/flashcards/flashcards.js";
import { setupAboutView, showAboutView } from "../views/about/about.js";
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
import {
    addRoute,
    navigate,
    refresh as refreshRouter,
    setRouteGuard,
    start as startRouter
} from "./router.js";
import { setupLoginView, showLoginError, clearLoginError } from "../views/login/login.js";

// ---------- helpers ----------

function episodeIndexFromId(id) {
    return episodesData.findIndex((ep) => ep.id === id);
}

function currentIndex() {
    const ep = getState().currentEpisode;
    return ep ? episodesData.indexOf(ep) : -1;
}

const HOME_HASH = "#/";
let episodeReturnHash = HOME_HASH;
let profileReturnHash = HOME_HASH;
let flashcardsReturnHash = HOME_HASH;

function currentReturnHash() {
    const hash = location.hash || HOME_HASH;
    return hash.startsWith("#/") && hash !== "#/login" && hash !== "#/quiz"
        ? hash
        : HOME_HASH;
}

function returnFromProfile() {
    navigate(profileReturnHash || HOME_HASH);
}

function openFlashcards(cardId = null) {
    flashcardsReturnHash = currentReturnHash();
    navigate(cardId ? `#/flashcards/${encodeURIComponent(cardId)}` : "#/flashcards");
}

function returnFromFlashcards() {
    navigate(flashcardsReturnHash || HOME_HASH);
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
        // Remember the page that opened this episode (Show All, a profile, search, or Home).
        episodeReturnHash = currentReturnHash();
        if (episodeReturnHash.startsWith("#/episode/")) episodeReturnHash = HOME_HASH;
        navigate(`#/episode/${episodesData[index].id}`);
    }
}

function closeEpisodeView() {
    if (!isEpisodeViewOpen()) return;
    hideEpisodeView();
    // the video container stays inside the episode view; we only hide the view
    // so the YouTube iframe never leaves the DOM and audio keeps playing.
    if (location.hash.startsWith("#/episode")) {
        navigate(episodeReturnHash || HOME_HASH);
    }
}

// when the browser's back/forward changes the hash, the router dispatches.
// no separate popstate handler is needed: hash navigation fires hashchange.

// ---------- library and sharing ----------

function isLibraryItemSaved(type, id) {
    return getState().savedItems.some((item) => item.type === type && item.id === id);
}

function openSavedItem(item) {
    if (!item) return;
    if (item.type === "episode") {
        openEpisode(episodeIndexFromId(item.id));
    } else if (item.type === "figure") {
        const figure = figuresData.find((entry) => entry.id === item.id);
        if (figure) openFigure(figure);
    } else if (item.type === "profile") {
        const member = membersData.find((entry) => entry.id === item.id);
        if (member) openMember(member);
    } else if (item.type === "flashcard") {
        openFlashcards(item.id);
    }
}

function refreshLibrarySurfaces() {
    const savedItems = getState().savedItems;
    renderSavedList(savedItems, openSavedItem);
    renderLibraryView(savedItems);
    syncHeartButtons();
    refreshProfileFavoriteState();
    refreshFlashcardSavedState();
}

const pendingLibraryChanges = new Set();

function toggleLibraryItem(type, id) {
    const resolved = resolveLibraryItem({ type, id });
    const user = getState().user;
    if (!resolved) return false;
    if (!user?.uid) {
        showToast("Sign in to save items to Your Library");
        return false;
    }

    const key = `${user.uid}:${type}:${id}`;
    if (pendingLibraryChanges.has(key)) return isLibraryItemSaved(type, id);

    const savedItems = [...getState().savedItems];
    const existingIndex = savedItems.findIndex((item) => item.type === type && item.id === id);
    const isNowSaved = existingIndex === -1;
    const nextItems = isNowSaved
        ? [{ type, id }, ...savedItems]
        : savedItems.filter((item) => !(item.type === type && item.id === id));

    // Update the interface immediately, while Firestore remains the source of truth.
    setState({ savedItems: nextItems });
    refreshLibrarySurfaces();
    showToast(isNowSaved ? "Added to Your Library" : "Removed from Your Library");

    pendingLibraryChanges.add(key);
    const write = isNowSaved
        ? saveLibraryItem(user.uid, type, id)
        : removeLibraryItem(user.uid, type, id);

    write.catch((error) => {
        console.error("Could not update Your Library:", error);

        // Roll back only this item, preserving any other saves made while the request was pending.
        if (getState().user?.uid === user.uid) {
            const currentItems = [...getState().savedItems];
            const withoutItem = currentItems.filter((item) => !(item.type === type && item.id === id));
            if (!isNowSaved) {
                withoutItem.splice(Math.min(existingIndex, withoutItem.length), 0, { type, id });
            }
            setState({ savedItems: withoutItem });
            refreshLibrarySurfaces();
        }

        showToast("Couldn't update Your Library. Check your connection and try again.");
    }).finally(() => {
        pendingLibraryChanges.delete(key);
    });

    return isNowSaved;
}

function syncHeartButtons() {
    const ep = getState().currentEpisode;
    const saved = ep ? isLibraryItemSaved("episode", ep.id) : false;
    setEpisodeViewSaved(saved);
    setPlayerBarSaved(saved);
}

function toggleCurrentSaved() {
    const ep = getState().currentEpisode;
    if (ep) toggleLibraryItem("episode", ep.id);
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

function openMember(member) {
    profileReturnHash = currentReturnHash();
    navigate(`#/member/${member.id}`);
}

function openFigure(figure) {
    profileReturnHash = currentReturnHash();
    navigate(`#/figure/${figure.id}`);
}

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
    setupProfileMenu({
        onLogout: handleLogout,
        onLeaderboard: () => navigate("#/leaderboard"),
        onFlashcards: () => openFlashcards(),
        onAbout: () => navigate("#/about")
    });
    setupTabbar({ onSelect: selectTab });

    setupLibraryView({
        onSelect: openSavedItem,
        onRemove: toggleLibraryItem
    });

    setupHomeView({
        onSelectEpisode: selectEpisode,
        onSelectMember: openMember,
        onSelectFigure: openFigure,
        onShowAll: (category) => navigate(`#/${category}`)
    });

    setupSearchView({
        onSelectEpisode: selectEpisode,
        onSelectMember: openMember,
        onSelectFigure: openFigure,
    });

    setupCatalogView({
        onSelectEpisode: selectEpisode,
        onSelectMember: openMember,
        onSelectFigure: openFigure,
        onBack: goHome
    });

    setupProfileView({
        onBack: returnFromProfile,
        onSelectEpisode: selectEpisode,
        isSaved: isLibraryItemSaved,
        onToggleSaved: toggleLibraryItem
    });

    setupLeaderboardView({ onBack: goHome });
    setupFlashcardsView({
        onBack: returnFromFlashcards,
        isSaved: isLibraryItemSaved,
        onToggleSaved: toggleLibraryItem
    });
    setupAboutView({
        onBack: goHome,
        onPlay: () => openEpisode(0),
        onEpisodes: () => navigate("#/episodes"),
        onFigures: () => navigate("#/figures"),
        onFlashcards: () => openFlashcards()
    });

    setupQuizView({
        onClose: () => navigate("#/"),
        onSubmitted: () => {
            quizSubmissionStatus = "submitted";
            setQuizButtonVisible(false);
        }
    });

    setupEpisodeView({
        onBack: closeEpisodeView,
        onToggleSaved: toggleCurrentSaved,
        onShare: shareEpisode,
        onVisibilityChange: setPlayerViewAction,
        onSelectEpisode: (ep) => loadEpisodeByIndex(episodesData.indexOf(ep)),
        onSelectMember: openMember
    });

    setupPlayerBar({
        onTogglePlay: togglePlayback,
        onPrevious: () => loadEpisodeByIndex((currentIndex() - 1 + episodesData.length) % episodesData.length),
        onNext: () => loadEpisodeByIndex((currentIndex() + 1) % episodesData.length),
        onOpen: () => openEpisode(currentIndex()),
        onMinimize: closeEpisodeView,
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

let explicitLogoutInProgress = false;
let rejectedAccountPending = false;
let authTransition = 0;
let quizSubmissionStatus = "checking";

function stashPendingHash(hash = location.hash) {
    if (!hash || hash === "#/login" || !hash.startsWith("#/")) return;

    try {
        sessionStorage.setItem(PENDING_HASH_KEY, hash);
    } catch {
        // Storage can be unavailable in private mode; login still works.
    }
}

function consumePendingHash() {
    try {
        const pending = sessionStorage.getItem(PENDING_HASH_KEY);
        sessionStorage.removeItem(PENDING_HASH_KEY);

        if (!pending || !pending.startsWith("#/") || pending === "#/login") return null;
        return pending;
    } catch {
        return null;
    }
}

function clearPendingHash() {
    try {
        sessionStorage.removeItem(PENDING_HASH_KEY);
    } catch {
        // Storage can be unavailable in private mode.
    }
}

async function handleLogout() {
    // Explicit logout is not a resumable interruption: the next login starts at Home.
    explicitLogoutInProgress = true;
    clearPendingHash();

    try {
        await signOutUser();
    } catch (error) {
        explicitLogoutInProgress = false;
        throw error;
    }
}

function guardRoute({ isPublic, hash, path }) {
    const { authStatus } = getState();

    // Never redirect while Firebase is still restoring the previous session.
    if (authStatus === "checking") return false;

    if (isPublic) {
        if (authStatus === "authenticated") {
            document.body.dataset.route = "app";
            navigate(consumePendingHash() || "#/");
            return false;
        }

        if (explicitLogoutInProgress || rejectedAccountPending) {
            clearPendingHash();
        }
        explicitLogoutInProgress = false;

        if (rejectedAccountPending) {
            rejectedAccountPending = false;
            showLoginError("This account isn't eligible to use Justify. Sign in with a verified @cvsu.edu.ph account.");
        }

        document.body.dataset.route = "login";
        document.title = "Log in — Justify";
        return true;
    }

    if (authStatus !== "authenticated") {
        const isExplicitLogout = explicitLogoutInProgress;
        const isRejectedAccount = rejectedAccountPending;

        if (isExplicitLogout || isRejectedAccount) {
            clearPendingHash();
        } else {
            stashPendingHash(hash);
        }

        explicitLogoutInProgress = false;
        rejectedAccountPending = false;
        document.body.dataset.route = "login";
        document.title = "Log in — Justify";

        if (isRejectedAccount) {
            showLoginError("This account isn't eligible to use Justify. Sign in with a verified @cvsu.edu.ph account.");
        }

        navigate("#/login");
        return false;
    }

    if (path === "/quiz") {
        if (quizSubmissionStatus === "checking" || quizSubmissionStatus === "unknown") {
            return false;
        }

        if (quizSubmissionStatus === "submitted") {
            document.body.dataset.route = "app";
            navigate("#/");
            showToast("You've already submitted the quiz. Retakes aren't available.");
            return false;
        }

        if (quizSubmissionStatus !== "available") {
            document.body.dataset.route = "app";
            navigate("#/");
            showToast("We couldn't verify your quiz eligibility. Please try again after checking your connection.");
            return false;
        }
    }

    document.body.dataset.route = "app";
    document.title = "Justify";
    return true;
}

function showLoginRoute() {
    document.body.dataset.view = "login";
    document.title = "Log in — Justify";
    hideEpisodeView();
    hideQuizView();
    closeProfileMenu(false);
}

function showProfileRoute(kind, id) {
    if (blockRouteWhileQuizIsActive()) return;
    hideEpisodeView();
    hideQuizView();
    setActiveTab("home");
    if (!showProfile(kind, id)) navigate("#/");
}

function initApp() {
    // Login is public; every other route is protected by the central route guard.
    addRoute("/login", showLoginRoute, { public: true });

    addRoute("/", () => {
        if (blockRouteWhileQuizIsActive()) return;
        document.title = "Justify";
        hideEpisodeView();
        hideQuizView();
        setActiveTab("home");
        resetHome();
    });

    addRoute("/search", () => {
        if (blockRouteWhileQuizIsActive()) return;
        document.title = "Search — Justify";
        hideEpisodeView();
        hideQuizView();
        setActiveTab("search");
        const query = getState().searchQuery || "";
        showSearchResults(query);
        focusSearchBox();
    });

    addRoute("/episodes", () => {
        if (blockRouteWhileQuizIsActive()) return;
        document.title = "Trending episodes — Justify";
        hideEpisodeView();
        hideQuizView();
        setActiveTab("home");
        showCatalog("episodes");
    });

    addRoute("/members", () => {
        if (blockRouteWhileQuizIsActive()) return;
        document.title = "Group 1 — Justify";
        hideEpisodeView();
        hideQuizView();
        setActiveTab("home");
        showCatalog("members");
    });

    addRoute("/figures", () => {
        if (blockRouteWhileQuizIsActive()) return;
        document.title = "Historical figures — Justify";
        hideEpisodeView();
        hideQuizView();
        setActiveTab("home");
        showCatalog("figures");
    });

    addRoute("/member/:id", (params) => showProfileRoute("member", params.id));
    addRoute("/figure/:id", (params) => showProfileRoute("figure", params.id));

    addRoute("/leaderboard", () => {
        if (blockRouteWhileQuizIsActive()) return;
        hideEpisodeView();
        hideQuizView();
        closeProfileMenu(false);
        setActiveTab("home");
        document.title = "Leaderboard — Justify";
        showLeaderboardView();
    });

    addRoute("/flashcards/:id", (params) => {
        if (blockRouteWhileQuizIsActive()) return;
        hideEpisodeView();
        hideQuizView();
        closeProfileMenu(false);
        setActiveTab("home");
        document.title = "Flashcards — Justify";
        showFlashcardsView(params.id);
    });

    addRoute("/flashcards", () => {
        if (blockRouteWhileQuizIsActive()) return;
        hideEpisodeView();
        hideQuizView();
        closeProfileMenu(false);
        setActiveTab("home");
        document.title = "Flashcards — Justify";
        showFlashcardsView();
    });

    addRoute("/about", () => {
        if (blockRouteWhileQuizIsActive()) return;
        hideEpisodeView();
        hideQuizView();
        closeProfileMenu(false);
        setActiveTab("home");
        document.title = "About — Justify";
        showAboutView();
    });

    addRoute("/library", () => {
        if (blockRouteWhileQuizIsActive()) return;
        hideEpisodeView();
        hideQuizView();
        setActiveTab("library");
        document.title = "Your Library — Justify";
        showLibraryView(getState().savedItems);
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

    setRouteGuard(guardRoute);
    startRouter();
}

function showLoadError(error) {
    console.error("Startup failed:", error);
    document.body.textContent = "Part of the page couldn't load. Check your connection and reload.";
    document.documentElement.classList.remove("auth-pending");
}

// Load every view once. Login and the protected app share this document and router.
const pageReady = loadIncludes().then(() => {
    setupComponents();
    setupLoginView();
    initApp();
});
pageReady.catch(showLoadError);

async function handleAuthState(user) {
    const transition = ++authTransition;
    quizSubmissionStatus = user ? "checking" : "unknown";
    setQuizButtonVisible(false);

    if (user && !isAllowedUser(user)) {
        rejectedAccountPending = true;
        clearPendingHash();

        try {
            await signOutUser();
        } catch (error) {
            console.error("Could not reject an ineligible session:", error);
            if (transition !== authTransition) return;
            setState({ user: null, authStatus: "unauthenticated" });
            try {
                await pageReady;
                if (transition !== authTransition) return;
                refreshRouter();
                document.documentElement.classList.remove("auth-pending");
            } catch {
                // The shared startup handler already reports loading failures.
            }
        }
        return;
    }

    setState({
        user: user || null,
        authStatus: user ? "authenticated" : "unauthenticated",
        savedItems: []
    });

    try {
        await pageReady;
    } catch {
        return; // Already reported by showLoadError.
    }

    // Ignore an older callback if auth changed again while the page fragments loaded.
    if (transition !== authTransition) return;

    if (user) {
        try {
            // Import old local-only saves once, then remove their cache keys.
            await migrateLegacyLibraryItems(user.uid);
            if (transition !== authTransition) return;

            const savedItems = await loadLibraryItems(user.uid);
            if (transition !== authTransition) return;
            setState({ savedItems });
        } catch (error) {
            if (transition !== authTransition) return;
            console.error("Could not load Your Library from Firestore:", error);
            showToast("Couldn't load Your Library. Check your connection and Firestore rules.");
        }
    }

    refreshLibrarySurfaces();

    if (user) {
        rejectedAccountPending = false;
        clearLoginError();
        renderProfile(user);
        loadYouTubeApi();

        try {
            const existingSubmission = await fetchQuizSubmission();
            if (transition !== authTransition) return;

            quizSubmissionStatus = existingSubmission ? "submitted" : "available";
            setQuizButtonVisible(!existingSubmission);
        } catch (error) {
            if (transition !== authTransition) return;

            quizSubmissionStatus = "error";
            setQuizButtonVisible(false);
            console.error("Could not verify quiz submission status:", error);
            showToast("Couldn't verify quiz availability. Check your connection and reload.");
        }
    } else {
        quizSubmissionStatus = "unknown";
        setQuizButtonVisible(false);
    }

    refreshRouter();
    document.getElementById("auth-timeout")?.remove();
    document.documentElement.classList.remove("auth-pending");
}


// One observer owns auth state for the entire SPA.
watchAuth(handleAuthState);
