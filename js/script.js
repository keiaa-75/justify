import { isAllowedUser, signOutUser, watchAuth } from "./auth.js";

// =========================================================
// 1. Podcast Ep and Group Member Data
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
let elapsedSeconds = 0;
let progressTimer = null;

const episodesGrid = document.getElementById("episodes-grid");
const membersGrid = document.getElementById("members-grid");
const episodesPrevBtn = document.getElementById("episodes-prev");
const membersPrevBtn = document.getElementById("members-prev");
const searchInput = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search");

function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function updateProgressBar(durationSec) {
    const currentTimeEl = document.querySelector(".progress-wrap span:first-child");
    const totalTimeEl = document.getElementById("player-duration");
    const fillEl = document.querySelector(".progress-fill");

    const clamped = Math.min(elapsedSeconds, durationSec);
    const percent = durationSec > 0 ? (clamped / durationSec) * 100 : 0;

    currentTimeEl.textContent = formatTime(clamped);
    totalTimeEl.textContent = formatTime(durationSec);
    fillEl.style.width = `${percent}%`;
}

// =========================================================
// 3. Render Carousel Cards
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
            const idx = episodesData.findIndex((item) => item.id === ep.id);
            openEpisodeModal(idx);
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
            if (idx !== -1) openEpisodeModal(idx);
        });
        membersGrid.appendChild(card);
    });

    syncArrowVisibility(membersGrid, membersPrevBtn);
}

// =========================================================
// 4. Carousel Scroll Arrows (Only show left once Scrolled)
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
// 5. Working Search Bar (Will add Animation soon)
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
// 6. Embedded Podcast Player Modal and the Bottom Bar
// =========================================================
const playerModal = document.getElementById("player-modal");
const embedContainer = document.getElementById("embed-container");

function startProgressTracking(durationSec) {
    clearInterval(progressTimer);
    elapsedSeconds = 0;
    updateProgressBar(durationSec);

    progressTimer = setInterval(() => {
        if (elapsedSeconds < durationSec) {
            elapsedSeconds += 1;
            updateProgressBar(durationSec);
        } else {
            clearInterval(progressTimer);
        }
    }, 1000);
}

function openEpisodeModal(index) {
    currentIndex = index;
    const ep = episodesData[index];

    document.getElementById("modal-episode-title").textContent = ep.title;
    document.getElementById("modal-episode-meta").textContent = `${ep.speaker} • ${formatTime(ep.durationSeconds)}`;
    document.getElementById("modal-episode-desc").textContent = ep.description;

    embedContainer.innerHTML = `<iframe src="${ep.embedUrl}" allowfullscreen allow="autoplay; encrypted-media"></iframe>`;

    document.getElementById("player-title").textContent = ep.title;
    document.getElementById("player-speaker").textContent = ep.speaker;
    document.getElementById("mini-cover").innerHTML = `<img src="${ep.cover}" alt="Cover" />`;
    document.getElementById("reopen-embed-btn").disabled = false;

    // On phones the mini player stays hidden until the first episode is played
    document.body.classList.add("has-player");

    startProgressTracking(ep.durationSeconds);
    playerModal.classList.remove("hidden");
}

document.getElementById("close-player-modal").addEventListener("click", () => {
    playerModal.classList.add("hidden");
    embedContainer.innerHTML = "";
});

document.getElementById("reopen-embed-btn").addEventListener("click", () => {
    if (currentIndex !== -1) openEpisodeModal(currentIndex);
});

document.getElementById("main-play-toggle").addEventListener("click", () => {
    openEpisodeModal(currentIndex === -1 ? 0 : currentIndex);
});

document.getElementById("next-btn").addEventListener("click", () => {
    const nextIdx = (currentIndex + 1) % episodesData.length;
    openEpisodeModal(nextIdx);
});

document.getElementById("prev-btn").addEventListener("click", () => {
    const prevIdx = (currentIndex - 1 + episodesData.length) % episodesData.length;
    openEpisodeModal(prevIdx);
});

// Save to Sidebar Library
document.getElementById("save-to-list-btn").addEventListener("click", () => {
    if (currentIndex === -1) return;
    const ep = episodesData[currentIndex];
    if (!savedEpisodes.some((item) => item.id === ep.id)) {
        savedEpisodes.push(ep);
        renderSavedList();
    }
});

function renderSavedList() {
    const listEl = document.getElementById("saved-list");
    listEl.innerHTML = "";
    savedEpisodes.forEach((ep) => {
        const div = document.createElement("div");
        div.className = "saved-item";
        div.textContent = ep.title;
        div.addEventListener("click", () => {
            const idx = episodesData.findIndex((item) => item.id === ep.id);
            openEpisodeModal(idx);
        });
        listEl.appendChild(div);
    });
}

// =========================================================
// 7. Mobile Tab Bar (Home / Search / Your Library)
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

        if (view === "home") resetView();
        setView(view);
        if (view === "search") searchInput.focus();
    });
});

// =========================================================
// 8. Profile Menu (dropdown on desktop, full screen on phones)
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

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isProfileMenuOpen()) {
        setProfileMenu(false);
        profileBtn.focus();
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
// 9. Auth Gate and Startup
// =========================================================
let appStarted = false;

function initApp() {
    renderEpisodes(episodesData);
    renderMembers(membersData);
    syncArrowVisibility(episodesGrid, episodesPrevBtn);
    syncArrowVisibility(membersGrid, membersPrevBtn);
}

// Only a signed-in, verified @cvsu.edu.ph account may see the app.
watchAuth(async (user) => {
    if (!user) {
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