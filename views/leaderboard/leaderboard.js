import { auth, fetchLeaderboard } from "../../services/firebase.js";

let backHandler = () => {};

function makeAvatar(person, extraClass = "") {
    const avatar = document.createElement("span");
    avatar.className = `leaderboard-avatar ${extraClass}`.trim();
    const name = String(person.name || "Student").trim();
    avatar.textContent = (name.charAt(0) || "S").toUpperCase();

    const photoURL = typeof person.photoURL === "string" ? person.photoURL : "";
    if (photoURL.startsWith("https://")) {
        const image = document.createElement("img");
        image.src = photoURL;
        image.alt = "";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => image.remove(), { once: true });
        avatar.replaceChildren(image);
        avatar.append(document.createTextNode((name.charAt(0) || "S").toUpperCase()));
        // The fallback initial remains visible only if the image fails.
        image.addEventListener("load", () => {
            avatar.classList.add("has-photo");
        }, { once: true });
    }
    return avatar;
}

function createPodiumEntry(person, rank) {
    const card = document.createElement("article");
    card.className = `leaderboard-podium-entry is-${["first", "second", "third"][rank - 1]}`;

    const crown = document.createElement("span");
    crown.className = "leaderboard-crown icon";
    crown.setAttribute("aria-hidden", "true");
    crown.textContent = rank === 1 ? "emoji_events" : rank === 2 ? "workspace_premium" : "military_tech";

    const avatar = makeAvatar(person, "leaderboard-avatar--podium");
    const name = document.createElement("strong");
    name.className = "leaderboard-podium-name";
    name.textContent = person.name || "Student";

    const points = document.createElement("span");
    points.className = "leaderboard-podium-points";
    points.textContent = `${Number(person.points || 0).toLocaleString()} pts`;

    const rankLabel = document.createElement("span");
    rankLabel.className = "leaderboard-podium-rank";
    rankLabel.textContent = `#${rank}`;

    card.append(crown, avatar, name, points, rankLabel);
    return card;
}

function createRankingRow(person, index, currentUid) {
    const item = document.createElement("li");
    item.className = "leaderboard-row";
    if (currentUid && person.uid === currentUid) item.classList.add("is-me");

    const identity = document.createElement("div");
    identity.className = "leaderboard-row-identity";
    const rank = document.createElement("span");
    rank.className = "leaderboard-row-rank";
    rank.textContent = String(index + 1).padStart(2, "0");
    const avatar = makeAvatar(person);
    const nameWrap = document.createElement("div");
    nameWrap.className = "leaderboard-row-name-wrap";
    const name = document.createElement("strong");
    name.textContent = person.name || "Student";
    const note = document.createElement("span");
    note.textContent = currentUid && person.uid === currentUid ? "You" : "Justify learner";
    nameWrap.append(name, note);
    identity.append(rank, avatar, nameWrap);

    const correct = document.createElement("span");
    correct.className = "leaderboard-row-correct";
    const total = Number(person.total || 0);
    const right = Number(person.rawScore ?? person.rightCount ?? person.score ?? 0);
    correct.textContent = `${right}/${total || 10}`;

    const points = document.createElement("strong");
    points.className = "leaderboard-row-points";
    points.textContent = Number(person.points || 0).toLocaleString();

    item.append(identity, correct, points);
    return item;
}

function renderLeaderboard(rows) {
    const podium = document.getElementById("leaderboard-podium");
    const list = document.getElementById("leaderboard-list");
    const count = document.getElementById("leaderboard-participant-count");
    const yourRank = document.getElementById("leaderboard-your-rank");
    const currentUid = auth.currentUser?.uid;

    count.textContent = rows.length.toLocaleString();
    podium.replaceChildren();
    list.replaceChildren();

    if (!rows.length) {
        const empty = document.createElement("p");
        empty.className = "leaderboard-status";
        empty.textContent = "No quiz scores yet. Be the first to take the Justify quiz.";
        podium.append(empty);
        const row = document.createElement("li");
        row.className = "leaderboard-status";
        row.textContent = "Your name can be the first one here.";
        list.append(row);
        yourRank.textContent = "No ranking yet";
        return;
    }

    rows.slice(0, 3).forEach((person, index) => {
        podium.append(createPodiumEntry(person, index + 1));
    });

    const myIndex = currentUid ? rows.findIndex((row) => row.uid === currentUid) : -1;
    yourRank.textContent = myIndex >= 0 ? `Your rank · #${myIndex + 1}` : "Top 50 submissions shown";

    rows.forEach((person, index) => {
        list.append(createRankingRow(person, index, currentUid));
    });
}

export function setupLeaderboardView({ onBack }) {
    backHandler = onBack || (() => {});
    document.getElementById("leaderboard-back").addEventListener("click", backHandler);
}

export async function showLeaderboardView() {
    document.body.dataset.view = "leaderboard";
    document.querySelector(".main-content")?.scrollTo(0, 0);
    document.getElementById("leaderboard-podium").innerHTML = '<p class="leaderboard-status">Loading the standings…</p>';
    document.getElementById("leaderboard-list").innerHTML = '<li class="leaderboard-status">Fetching scores…</li>';
    document.getElementById("leaderboard-your-rank").textContent = "";

    try {
        const rows = await fetchLeaderboard(50);
        // A route change while the request was in flight should not update a hidden page.
        if (document.body.dataset.view !== "leaderboard") return;
        renderLeaderboard(rows);
    } catch (error) {
        console.error("Unable to load the Justify leaderboard:", error);
        if (document.body.dataset.view !== "leaderboard") return;
        document.getElementById("leaderboard-podium").innerHTML = '<p class="leaderboard-status">We couldn’t load the standings right now. Check your connection and try again.</p>';
        const errorRow = document.createElement("li");
        errorRow.className = "leaderboard-status";
        errorRow.textContent = "The rankings are temporarily unavailable.";
        document.getElementById("leaderboard-list").replaceChildren(errorRow);
    }
}
