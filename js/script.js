import { hasSubmittedQuizScore, isAllowedUser, signOutUser, watchAuth } from "./firebase.js";

// replace the placeholder embed links; the video id is read from the end of each url
const episodesData = [
    {
        id: "ep1",
        title: "What is Justice and Fairness?",
        speaker: "Episode 1",
        durationSeconds: 213,
        memberIds: ["m1", "m2"],
        cover: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=500&q=80",
        description: "Exploring procedural fairness and equal protection under the law.",
        abstract: "What do justice and fairness really mean, and how do we determine what a person deserves? Through a casual podcast interview, the hosts introduce the fundamental concepts of justice and fairness, exploring their similarities, differences, and importance in everyday situations. This episode raises the central question of the entire series: How do we know what people truly deserve?",
        embedUrl: "https://youtube.com/embed/jgH1ndob5Fc"
    },
    {
        id: "ep2",
        title: "Principles of Justice",
        speaker: "Episode 2",
        durationSeconds: 727,
        memberIds: ["m1", "m2", "m3", "m4"],
        cover: "https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=500&q=80",
        description: "Free expression, press freedom, and core principles of justice.",
        abstract: "What makes a decision fair or unfair? Through an interactive game show called Ikaw ang Hukom, participants are presented with different cases and must decide whether each situation is justified. As the cases unfold, the audience discovers the principles behind fair treatment, including need, desert, contribution, and effort, while recognizing how factors such as age, sex, race, religion, and family connections can lead to discrimination.",
        embedUrl: "https://www.youtube.com/embed/JXM6JHoskL4"
    },
    {
        id: "ep3",
        title: "Three Kinds of Justice",
        speaker: "Episode 3",
        durationSeconds: 708,
        memberIds: ["m1", "m2", "m5", "m6", "m7"],
        cover: "https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=500&q=80",
        description: "Distributive, procedural, and retributive justice compared.",
        abstract: "Justice takes different forms depending on the situation. Through three documentary-style case files involving a plantation, a courtroom, and a mining community, this episode explores distributive, retributive, and compensatory justice. Each case reveals how fairness applies to the distribution of resources, the administration of appropriate punishment, and the compensation of individuals who have suffered harm.",
        embedUrl: "https://www.youtube.com/embed/v0iFldyHDCc"
    },
    {
        id: "ep4",
        title: "Distributive Justice",
        speaker: "Episode 4",
        durationSeconds: 900,
        memberIds: ["m1", "m2", "m8"],
        cover: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=500&q=80",
        description: "Fair allocation of rights, resources, and opportunities.",
        abstract: "If you had to divide ten pieces of bread among several people, how would you make sure everyone receives a fair share? Using an everyday situation and a community relief distribution scenario, this episode explores distributive justice and the challenges of allocating limited resources. It examines the total goods available, the procedures used to distribute them, and the resulting pattern of distribution.",
        embedUrl: "https://www.youtube.com/embed/JUaiALFQoxQ"
    },
    {
        id: "ep5",
        title: "Egalitarianism",
        speaker: "Episode 5",
        durationSeconds: 1250,
        memberIds: ["m1", "m2", "m9"],
        cover: "https://images.unsplash.com/photo-1479142506502-19b3a3b7ff33?auto=format&fit=crop&w=500&q=80",
        description: "Rehabilitation and community healing in modern justice systems.",
        abstract: "Does equality mean everyone should receive exactly the same treatment? Through a random-draw activity, this episode introduces nine types of egalitarianism, covering economic, moral, legal, political, luck, gender, racial, opportunity, and Christian equality. Discover how each type addresses inequality and why equal human worth remains an important foundation of a just society.",
        embedUrl: "https://www.youtube.com/embed/99BXYov9ses"
    },
    {
        id: "ep6",
        title: "Capitalist Justice",
        speaker: "Episode 6",
        durationSeconds: 544,
        memberIds: ["m1", "m2", "m10"],
        cover: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=500&q=80",
        description: "Why accessible counsel matters for every citizen.",
        abstract: "How does a small neighborhood bakery demonstrate the principles of capitalism? Through the story of a family-owned bakery, this episode explores the six characteristics of capitalism: private property, capital accumulation, wage labor, voluntary exchange, the price system, and competitive markets. It also discusses how capitalist justice emphasizes productivity, effort, and individual contribution as the basis for rewards.",
        embedUrl: "https://www.youtube.com/embed/jZmhCfuk-_4"
    },
    {
        id: "ep7",
        title: "Socialist Justice",
        speaker: "Episode 7",
        durationSeconds: 833,
        memberIds: ["m1", "m2", "m10", "m11"],
        cover: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=500&q=80",
        description: "Why accessible counsel matters for every citizen.",
        abstract: "What if everyone contributed according to their abilities but received according to their needs? Through a historical timeline and a face-off between different economic perspectives, this episode explores socialist justice and its emphasis on equality and social welfare. It introduces the ideas of Karl Marx and Friedrich Engels, including the principles of contribution and need, while comparing how capitalist and socialist perspectives approach the distribution of resources.",
        embedUrl: "https://www.youtube.com/embed/MQ3pq1MYY8M"
    },
    {
        id: "ep8",
        title: "State and Citizens: Responsibility to Each Other",
        speaker: "Episode 8",
        durationSeconds: 746,
        memberIds: ["m1", "m2", "m12", "m13"],
        cover: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=500&q=80",
        description: "Why accessible counsel matters for every citizen.",
        abstract: "What does the government actually do for its citizens, and what responsibilities do citizens have in return? Through simulated messages from the public, this episode explores the roles of the state as a protector, provider, and investor. It also discusses the responsibilities of citizens in supporting the Constitution, obeying laws, participating in democracy, respecting others, and contributing to their communities.",
        embedUrl: "https://www.youtube.com/embed/ouPkIGekkYA"
    },
    {
        id: "ep9",
        title: "Principles of Taxation",
        speaker: "Episode 9",
        durationSeconds: 746,
        memberIds: ["m1", "m2", "m14"],
        cover: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=500&q=80",
        description: "Why accessible counsel matters for every citizen.",
        abstract: "Even as students, we encounter taxes in our everyday purchases. But where does that money go, and what makes a tax system fair? Starting with an ordinary receipt, this episode explores the purpose of taxation and its connection to public services and national development. It introduces the eleven principles of taxation and challenges the audience to identify which principles are violated by poorly designed tax policies.",
        embedUrl: "https://www.youtube.com/embed/GcDWJ5-xmes"
    },
    {
        id: "ep10",
        title: "Outro of Presentation",
        speaker: "Outro",
        durationSeconds: 746,
        cover: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=500&q=80",
        description: "Why accessible counsel matters for every citizen.",
        abstract: "As the series comes to a close, all the speakers come together to revisit the lessons and ideas explored throughout the nine episodes. From understanding justice and fairness to examining equality, economic systems, government responsibilities, and taxation, this final segment brings everything together under one central idea: the common good. It highlights how justice is not simply about knowing what is fair, but also about recognizing our shared responsibilities in building a society where everyone's dignity, rights, and well-being are valued.",
        embedUrl: "https://www.youtube.com/embed/fp2JxfvjASQ"
    }
];

const membersData = [
    {
        id: "m1",
        name: "Chloey Doringo",
        role: "Host",
        episodeId: "ep1",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m2",
        name: "Jilrosh Abarte",
        role: "Co-Host",
        episodeId: "ep2",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m3",
        name: "Jeggor Crucillo",
        role: "Professor",
        episodeId: "ep3",
        avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m4",
        name: "Mark Nathan Alvarez",
        role: "HR Manager",
        episodeId: "ep4",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m5",
        name: "Nico Barrera",
        role: "Historian",
        episodeId: "ep3",
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m6",
        name: "Franchesca Elliese Casuga",
        role: "Lawyer",
        episodeId: "ep3",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m7",
        name: "Karl Ephraim Borja",
        role: "Labor Advocate",
        episodeId: "ep3",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m8",
        name: "Aila Nicole Formento",
        role: "Policy Analyst",
        episodeId: "ep4",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m9",
        name: "Miguel Dela Pena",
        role: "Human Rights Advocate",
        episodeId: "ep5",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m10",
        name: "Argel Joseph Barredo",
        role: "Economist",
        episodeId: "ep6",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m11",
        name: "Lebron-James Pulido Beltran",
        role: "Political Theorist",
        episodeId: "ep7",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m12",
        name: "Albert Flores",
        role: "Constitutional Lawyer",
        episodeId: "ep8",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m13",
        name: "Renz Fernandes",
        role: "Civic Educator",
        episodeId: "ep8",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    },
    {
        id: "m14",
        name: "Rejhinna Nicole",
        role: "Tax Accountant",
        episodeId: "ep9",
        avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"
    }
];

const placeholderPhrases = [
    "What do you want to listen to?",
    "Search Episodes, Group Members, or Playlists...",
    "Find podcasts or albums...",
];

let currentIndex = -1;
let savedEpisodes = [];

const mainContent = document.querySelector(".main-content");
const episodesGrid = document.getElementById("episodes-grid");
const membersGrid = document.getElementById("members-grid");
const episodesPrevBtn = document.getElementById("episodes-prev");
const membersPrevBtn = document.getElementById("members-prev");
const episodesNextBtn = document.getElementById("episodes-next");
const membersNextBtn = document.getElementById("members-next");
const searchInput = document.getElementById("search-input");
const searchBar = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search");

const episodeView = document.getElementById("episode-view");
const evVideo = document.getElementById("ev-video");
const evHeart = document.getElementById("ev-heart");
const barHeart = document.getElementById("bar-heart");
const playToggle = document.getElementById("main-play-toggle");
const toastEl = document.getElementById("toast");

function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = Math.floor(totalSec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

// e.g. 765 -> "13 min", 3720 -> "1 hr 2 min"
function formatLongDuration(totalSec) {
    const totalMin = Math.max(1, Math.round(totalSec / 60));
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;

    if (hours === 0) return `${mins} min`;
    return mins === 0 ? `${hours} hr` : `${hours} hr ${mins} min`;
}

function videoIdOf(ep) {
    return new URL(ep.embedUrl).pathname.split("/").filter(Boolean).pop();
}

function episodeIndexFromHash() {
    const id = new URLSearchParams(location.hash.slice(1)).get("episode");
    return episodesData.findIndex((ep) => ep.id === id);
}

function renderEpisodes(list) {
    episodesGrid.innerHTML = "";
    const noMsg = document.getElementById("no-episodes-msg");

    if (list.length === 0) {
    noMsg.classList.remove("hidden");
    requestAnimationFrame(() => syncArrowVisibility(episodesGrid, episodesPrevBtn, episodesNextBtn));
    return;
    }
    noMsg.classList.add("hidden");
    requestAnimationFrame(() => syncArrowVisibility(episodesGrid, episodesPrevBtn, episodesNextBtn));

    list.forEach((ep) => {
        const card = document.createElement("div");
        card.className = "media-card";
        card.innerHTML = `
            <div class="cover-wrapper">
                <img src="${ep.cover}" alt="${ep.title}" />
                <button type="button" class="hover-play-btn" title="Play Episode" aria-label="Play ${ep.title}">
                    <span class="icon fill" aria-hidden="true">play_arrow</span>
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
        requestAnimationFrame(() => syncArrowVisibility(membersGrid, membersPrevBtn, membersNextBtn));
        return;
    }
    noMsg.classList.add("hidden");
    requestAnimationFrame(() => syncArrowVisibility(membersGrid, membersPrevBtn, membersNextBtn));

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

const SCROLL_STEP = 480;

function syncArrowVisibility(track, prevBtn, nextBtn = null) {
    if (!track) return;

    const wrapper = track.closest(".carousel-wrapper");
    const hasOverflow = track.scrollWidth > track.clientWidth + 2;
    const atStart = track.scrollLeft <= 5;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;

    if (prevBtn) {
        prevBtn.classList.toggle("visible", hasOverflow && !atStart);
    }

    if (nextBtn) {
        nextBtn.classList.toggle("hidden", !hasOverflow || atEnd);
    }

    if (wrapper) {
        wrapper.classList.toggle("no-overflow", !hasOverflow);
        wrapper.classList.toggle("can-scroll-left", hasOverflow && !atStart);
        wrapper.classList.toggle("can-scroll-right", hasOverflow && !atEnd);
    }
}

episodesGrid.addEventListener("scroll", () =>
    syncArrowVisibility(episodesGrid, episodesPrevBtn, episodesNextBtn)
);
membersGrid.addEventListener("scroll", () =>
    syncArrowVisibility(membersGrid, membersPrevBtn, membersNextBtn)
);

episodesPrevBtn.addEventListener("click", () => {
    episodesGrid.scrollBy({ left: -SCROLL_STEP, behavior: "smooth" });
});

episodesNextBtn.addEventListener("click", () => {
    episodesGrid.scrollBy({ left: SCROLL_STEP, behavior: "smooth" });
});

membersPrevBtn.addEventListener("click", () => {
    membersGrid.scrollBy({ left: -SCROLL_STEP, behavior: "smooth" });
});

membersNextBtn.addEventListener("click", () => {
    membersGrid.scrollBy({ left: SCROLL_STEP, behavior: "smooth" });
});

// one player lives in the episode view for the whole session, so hiding the view never interrupts audio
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

    // another episode was chosen while the api was loading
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

    // continue with the next episode, stop after the last one
    if (state === YT_STATE.ENDED && currentIndex < episodesData.length - 1) {
        loadEpisode(currentIndex + 1);
    }
}

function setPlayingUI(isPlaying) {
    playToggle.querySelector(".icon").textContent = isPlaying ? "pause" : "play_arrow";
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

function formatDurationLabel(seconds) {
    if (typeof seconds !== "number" || Number.isNaN(seconds) || seconds <= 0) return "";
    const exactMins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${exactMins}:${String(secs).padStart(2, "0")}`;
}

function renderEpisodeDetails(ep) {
    if (!ep) return;

    const descEl = document.getElementById("ev-desc");
    const runtimePill = document.getElementById("ev-runtime-pill");
    const membersEl = document.getElementById("ev-members");
    const membersSection = document.getElementById("ev-members-section");

    if (descEl) {
        descEl.textContent = ep.abstract || ep.description || "";
    }

    if (runtimePill) {
        runtimePill.textContent = "";
        runtimePill.classList.add("hidden");
    }

    if (membersEl && membersSection && typeof membersData !== "undefined") {
        const featured = membersData.filter((m) =>
            Array.isArray(ep.memberIds)
                ? ep.memberIds.includes(m.id)
                : m.episodeId === ep.id
        );

        membersEl.innerHTML = "";

        if (featured.length === 0) {
            membersSection.classList.add("hidden");
        } else {
            membersSection.classList.remove("hidden");
            featured.forEach((member) => {
                const chip = document.createElement("div");
                chip.className = "ev-member-chip";
                chip.innerHTML = `
                    ${
                        member.avatar
                            ? `<img src="${member.avatar}" alt="${member.name}" />`
                            : `<span class="ev-member-chip-fallback"><span class="icon" aria-hidden="true">person</span></span>`
                    }
                    <div class="ev-member-info">
                        <span class="ev-member-name">${member.name}</span>
                        <span class="ev-member-role">${member.role || "Featured Member"}</span>
                    </div>
                `;
                membersEl.appendChild(chip);
            });
        }
    }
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

// switches the episode everywhere without opening or closing the view
function loadEpisode(index) {
    currentIndex = index;
    const ep = episodesData[index];

    if (viewOpen) {
        history.replaceState({ view: "episode" }, "", `#episode=${ep.id}`);
    }

    renderEpisodeView(ep);
    if (viewOpen) scrollEpisodeToTop();

    document.getElementById("player-title").textContent = ep.title;
    document.getElementById("player-speaker").textContent = ep.speaker;
    document.getElementById("mini-cover").innerHTML = `<img src="${ep.cover}" alt="" />`;
    document.getElementById("reopen-embed-btn").disabled = false;
    document.body.classList.add("has-player");

    updateProgress(0, ep.durationSeconds);
    syncHeartButtons();
    playVideo(ep);
}

playToggle.addEventListener("click", togglePlayback);

document.getElementById("next-btn").addEventListener("click", () => {
    loadEpisode((currentIndex + 1) % episodesData.length);
});

document.getElementById("prev-btn").addEventListener("click", () => {
    loadEpisode((currentIndex - 1 + episodesData.length) % episodesData.length);
});

let viewOpen = false;
let lastFocused = null;
let homeScroll = 0;

function renderEpisodeView(ep) {
    document.getElementById("ev-title").textContent = ep.title;
    document.getElementById("ev-meta").textContent = ep.speaker;
    renderEpisodeDetails(ep);
    renderNextList();
}

// the page scrolls itself on phones and inside the main panel on desktop
function scrollEpisodeToTop() {
    episodeView.scrollTop = 0;
    mainContent.scrollTop = 0;
}

// every other episode, starting with the one after the current one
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
    homeScroll = mainContent.scrollTop;
    episodeView.classList.remove("is-away");
    document.body.classList.add("episode-open");
    scrollEpisodeToTop();
    episodeView.focus({ preventScroll: true });
}

function hideEpisodeView() {
    if (!viewOpen) return;
    viewOpen = false;
    episodeView.classList.add("is-away");
    document.body.classList.remove("episode-open");
    mainContent.scrollTop = homeScroll;

    if (lastFocused && document.contains(lastFocused)) {
        lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
}

// opening the episode that is already loaded does not restart it
function openEpisode(index) {
    if (index === -1) return;
    if (index !== currentIndex) loadEpisode(index);

    if (!viewOpen) {
        // the history entry lets the phone's back button close the page
        history.pushState({ view: "episode" }, "", `#episode=${episodesData[index].id}`);
        showEpisodeView();
    }
}

function closeEpisodeView() {
    if (!viewOpen) return;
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

document.getElementById("ev-back").addEventListener("click", closeEpisodeView);
document.getElementById("reopen-embed-btn").addEventListener("click", () => openEpisode(currentIndex));
document.getElementById("now-playing").addEventListener("click", () => openEpisode(currentIndex));

let toastTimer = null;

function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

function isSaved(ep) {
    return savedEpisodes.some((item) => item.id === ep.id);
}

// the heart is one icon; saving just switches its fill axis
function syncHeartButtons() {
    const ep = episodesData[currentIndex];
    const saved = ep ? isSaved(ep) : false;

    [evHeart, barHeart].forEach((btn) => {
        btn.classList.toggle("is-saved", saved);
        btn.setAttribute("aria-pressed", String(saved));
        btn.setAttribute("aria-label", saved ? "Remove from Your Library" : "Save to Your Library");
        btn.querySelector(".icon").classList.toggle("fill", saved);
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

const tabButtons = document.querySelectorAll(".tabbar .tab");

// css reads body[data-view] to decide what a phone shows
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

// the logo is a link, but reloading the page would stop the audio
function goHome() {
    closeEpisodeView();
    resetView();
    setView("home");
}

document.getElementById("reset-home-btn").addEventListener("click", goHome);
document.querySelector(".brand-logo").addEventListener("click", (event) => {
    event.preventDefault();
    goHome();
});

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

// escape closes the profile menu first, then the episode view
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
        await signOutUser();
    } catch (error) {
        console.error("Sign-out failed:", error);
        logoutBtn.disabled = false;
    }
});

// photo urls end in "=s96-c"; request the size we need
function sizedPhoto(url, size) {
    return url.replace(/=s\d+-c$/, `=s${size}-c`);
}

function fillAvatar(container, user, size) {
    const initial = (user.displayName || user.email || "?").trim().charAt(0).toUpperCase();
    container.textContent = "";

    if (!user.photoURL) {
        container.textContent = initial;
        return;
    }

    const img = document.createElement("img");
    img.alt = "";
    // the image host can refuse requests that carry a referrer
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

    document.getElementById("menu-name").textContent = name;
    document.getElementById("menu-email").textContent = user.email;

    profileBtn.title = name;
    profileBtn.setAttribute("aria-label", `Account menu for ${name}`);
}

const PENDING_HASH_KEY = "justify:pending-hash";
let appStarted = false;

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
    renderEpisodes(episodesData);
    renderMembers(membersData);
    syncArrowVisibility(episodesGrid, episodesPrevBtn);
    syncArrowVisibility(membersGrid, membersPrevBtn);

    // fetch the player script early so the first tap feels instant
    loadYouTubeApi();

    restorePendingHash();
    openFromHash();
}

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

    renderProfile(user);

    if (!appStarted) {
        appStarted = true;
        initApp();
    }

    document.getElementById("auth-timeout")?.remove();
    document.documentElement.classList.remove("auth-pending");
});

let phraseIndex = 0;
let charIndex = 0;
let isDeleting = false;
let typingTimeout;
let blinkInterval;
let searchDebounceTimer;
const revealTimers = {};

function stopTypewriter(clearPlaceholder = false) {
    clearTimeout(typingTimeout);
    clearInterval(blinkInterval);
    if (clearPlaceholder && searchInput) {
        searchInput.placeholder = "";
    }
}

function restartTypewriter() {
    if (!searchInput || document.activeElement === searchInput || searchInput.value.trim() !== "") {
        return;
    }
    stopTypewriter(false);
    charIndex = 0;
    isDeleting = false;
    typingTimeout = setTimeout(playTypewriter, 100);
}

function playTypewriter() {
    if (!searchInput) return;

    clearTimeout(typingTimeout);
    clearInterval(blinkInterval);

    if (document.activeElement === searchInput || searchInput.value.trim() !== "") {
        searchInput.placeholder = "";
        return;
    }

    const currentPhrase = placeholderPhrases[phraseIndex];

    if (isDeleting) {
        charIndex = Math.max(0, charIndex - 1);
    } else {
        charIndex = Math.min(currentPhrase.length, charIndex + 1);
    }

    searchInput.placeholder = currentPhrase.substring(0, charIndex) + "|";

    let dynamicSpeed = isDeleting ? 40 : 80;

    if (!isDeleting && charIndex === currentPhrase.length) {
        dynamicSpeed = 2000;
        isDeleting = true;

        let cursorVisible = true;
        blinkInterval = setInterval(() => {
            if (document.activeElement === searchInput || searchInput.value.trim() !== "") {
                stopTypewriter(true);
                return;
            }
            cursorVisible = !cursorVisible;
            searchInput.placeholder = currentPhrase + (cursorVisible ? "|" : " ");
        }, 450);
    } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % placeholderPhrases.length;
        dynamicSpeed = 600;
    }

    typingTimeout = setTimeout(playTypewriter, dynamicSpeed);
}

function animateTrackCards(trackId, delayMs = 250) {
    const track = document.getElementById(trackId);
    if (!track) return;

    clearTimeout(revealTimers[trackId]);

    revealTimers[trackId] = setTimeout(() => {
        const cards = Array.from(track.children);

        cards.forEach((card, index) => {
            card.classList.remove("search-reveal");
            void card.offsetWidth;
            card.style.animationDelay = `${Math.min(index * 45, 270)}ms`;
            card.classList.add("search-reveal");
        });
    }, delayMs);
}

function resetView() {
    if (!searchInput) return;

    clearTimeout(searchDebounceTimer);
    searchInput.value = "";
    clearSearchBtn?.classList.add("hidden");

    if (typeof renderEpisodes === "function" && typeof episodesData !== "undefined") {
        renderEpisodes(episodesData);
    }
    if (typeof renderMembers === "function" && typeof membersData !== "undefined") {
        renderMembers(membersData);
    }

    animateTrackCards("episodes-grid", 0);
    animateTrackCards("members-grid", 0);

    restartTypewriter();
}

if (searchInput) {
    playTypewriter();

    searchInput.addEventListener("focus", () => {
        stopTypewriter(true);
    });

    searchInput.addEventListener("blur", () => {
        if (searchInput.value.trim() === "") {
            restartTypewriter();
        }
    });

    searchInput.addEventListener("input", (e) => {
        const query = e.target.value.trim().toLowerCase();

        if (query !== "") {
            stopTypewriter(true);
        }

        clearSearchBtn?.classList.toggle("hidden", query.length === 0);

        clearTimeout(searchDebounceTimer);

        searchDebounceTimer = setTimeout(() => {
            if (typeof closeEpisodeView === "function") {
                closeEpisodeView();
            }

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

            animateTrackCards("episodes-grid", 0);
            animateTrackCards("members-grid", 0);
        }, 250);
    });
}

clearSearchBtn?.addEventListener("click", resetView);
document.getElementById("show-all-episodes")?.addEventListener("click", resetView);
document.getElementById("show-all-members")?.addEventListener("click", resetView);
