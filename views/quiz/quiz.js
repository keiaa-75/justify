// the quiz view: live quiz with timer, scoring, confetti, and leaderboard.
// full-page view that pauses the podcast while open.
//   onClose()  called when the completed quiz returns to Justify
import { questions } from "../../data/quiz-questions.js";
import {
    auth,
    fetchQuizSubmission,
    saveQuizScore,
    fetchLeaderboard
} from "../../services/firebase.js";
import { togglePlayer, playerIsPlaying } from "../../services/player.js";

const SECONDS_PER_QUESTION = 20;

// --- DOM refs (queried lazily in showQuizView) ---

let lobbyEl, stageEl, resultsEl;
let startBtn, nextBtn, lobbyStatusEl;
let onSubmitted = () => {};
let startCheckInProgress = false;
let toggleShuffleEl;
let statusPillEl, scoreLiveEl, timerPillEl, timerTextEl, timerFillEl;
let stepLabelEl, questionTextEl, choiceButtons, feedbackTextEl;
let resultsScoreEl, resultsMsgEl, leaderboardListEl, leaderboardCountEl;

let quizOpen = false;
let quizCompleted = false;

// --- state ---
let deck = [];
let currentIndex = 0;
let rightCount = 0;
let wrongCount = 0;
let points = 0;
let answered = false;
let timeLeft = SECONDS_PER_QUESTION;
let timerInterval = null;
let audioCtx = null;
let confettiRaf = null;
let confettiParticles = [];

// --- Web Audio Cues ---

function getAudioContext() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}

function playCue(type) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === "correct") {
        [523.25, 659.25].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, now + i * 0.09);

            gain.gain.setValueAtTime(0.001, now + i * 0.09);
            gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.09 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.24);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.09);
            osc.stop(now + i * 0.09 + 0.25);
        });
    } else {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(125, now + 0.22);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
    }
}

function playClockTick(urgent = false) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(urgent ? 1050 : 760, now);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 520 : 380, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(urgent ? 0.09 : 0.05, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
}

// --- Confetti Burst ---

function getConfettiCanvas() {
    let canvas = document.getElementById("qz-confetti-canvas");
    if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.id = "qz-confetti-canvas";
        canvas.className = "qz-confetti-canvas";
        document.body.appendChild(canvas);
    }
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    return canvas;
}

function launchRightAnswerConfetti(originEl) {
    const canvas = getConfettiCanvas();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = originEl?.getBoundingClientRect();
    const originX = rect ? rect.left + rect.width / 2 : canvas.width / 2;
    const originY = rect ? rect.top + rect.height / 2 : canvas.height * 0.65;

    const palette = ["#F2F4F3", "#A9927D", "#8FD19E", "#C8B39E", "#6AA3B8"];

    for (let i = 0; i < 42; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
        const speed = 4 + Math.random() * 7.5;
        confettiParticles.push({
            x: originX,
            y: originY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            size: 5 + Math.random() * 6,
            color: palette[i % palette.length],
            rotation: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.25,
            alpha: 1,
            gravity: 0.26
        });
    }

    if (confettiRaf) return;

    const step = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        confettiParticles.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.99;
            p.rotation += p.vr;
            if (p.y > canvas.height * 0.72) {
                p.alpha -= 0.035;
            }

            if (p.alpha > 0) {
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
                ctx.restore();
            }
        });

        confettiParticles = confettiParticles.filter(
            (p) => p.alpha > 0 && p.y < canvas.height + 30
        );

        if (confettiParticles.length > 0) {
            confettiRaf = requestAnimationFrame(step);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            confettiRaf = null;
        }
    };

    confettiRaf = requestAnimationFrame(step);
}

// --- Timer ---

function formatSeconds(sec) {
    const s = Math.max(0, sec);
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function stopTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function renderTimerDisplay() {
    const isLow = !answered && timeLeft <= 6 && timeLeft > 0;
    timerTextEl.textContent = formatSeconds(timeLeft);
    timerPillEl.classList.toggle("is-urgent", isLow);

    if (timerFillEl) {
        const pct = Math.max(0, (timeLeft / SECONDS_PER_QUESTION) * 100);
        timerFillEl.style.width = `${pct}%`;
        timerFillEl.classList.toggle("is-urgent", isLow);
    }
}

function startTimer() {
    stopTimer();
    timeLeft = SECONDS_PER_QUESTION;
    renderTimerDisplay();

    timerInterval = setInterval(() => {
        if (answered) {
            stopTimer();
            return;
        }
        timeLeft -= 1;
        renderTimerDisplay();

        if (timeLeft > 0 && timeLeft <= 6) {
            playClockTick(timeLeft <= 3);
        }

        if (timeLeft <= 0) {
            stopTimer();
            handleTimeout();
        }
    }, 1000);
}

// --- Quiz Flow ---

function buildQuestionDeck() {
    const list = questions.map((item) => ({
        ...item,
        choices: [...item.choices]
    }));

    if (toggleShuffleEl && toggleShuffleEl.checked) {
        for (let i = list.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [list[i], list[j]] = [list[j], list[i]];
        }
    }
    return list;
}

function updateHud() {
    statusPillEl.innerHTML =
        `<span class="qz-count-correct">✓ ${rightCount}</span>` +
        `<span class="qz-count-divider" aria-hidden="true">|</span>` +
        `<span class="qz-count-wrong">✕ ${wrongCount}</span>`;
    statusPillEl.setAttribute("aria-label", `${rightCount} correct, ${wrongCount} incorrect`);
    scoreLiveEl.textContent = `${points} pts`;
}

function showLobbyStatus(message) {
    if (!lobbyStatusEl) return;
    lobbyStatusEl.textContent = message;
    lobbyStatusEl.classList.remove("hidden");
}

async function startQuiz() {
    if (startCheckInProgress) return;

    const startingUid = auth.currentUser?.uid;
    if (!startingUid) {
        showLobbyStatus("Your sign-in session is unavailable. Please sign in again.");
        return;
    }

    startCheckInProgress = true;
    startBtn.disabled = true;
    lobbyStatusEl?.classList.add("hidden");

    let existingSubmission;
    try {
        existingSubmission = await fetchQuizSubmission();
    } catch (error) {
        console.error("Failed to verify quiz submission status:", error);
        showLobbyStatus("We couldn't verify your previous submission. Check your connection and try again.");
        return;
    } finally {
        startCheckInProgress = false;
        if (startBtn && !startBtn.classList.contains("hidden")) {
            startBtn.disabled = false;
        }
    }

    // The account may have changed while the Firestore read was in flight.
    if (auth.currentUser?.uid !== startingUid) return;

    if (existingSubmission) {
        startBtn.classList.add("hidden");
        showLobbyStatus("You've already submitted this quiz. Retakes aren't available.");
        onSubmitted(existingSubmission);
        return;
    }

    getAudioContext();
    deck = buildQuestionDeck();
    currentIndex = 0;
    rightCount = 0;
    wrongCount = 0;
    points = 0;
    updateHud();

    lobbyEl.classList.add("hidden");
    resultsEl.classList.add("hidden");
    stageEl.classList.remove("hidden");

    renderQuestion();
}

function renderQuestion() {
    const item = deck[currentIndex];
    if (!item) return;

    answered = false;
    nextBtn.classList.add("hidden");
    stepLabelEl.textContent = `Question ${currentIndex + 1} of ${deck.length}`;
    questionTextEl.textContent = item.question;
    feedbackTextEl.textContent = "Choose an answer above.";

    choiceButtons.forEach((btn, idx) => {
        btn.disabled = false;
        btn.classList.remove("is-picked", "is-correct", "is-wrong", "is-dimmed");
        const label = btn.querySelector(".qz-choice-text");
        if (label) label.textContent = item.choices[idx] ?? "";
    });

    startTimer();
}

function lockChoices(selectedIdx) {
    const item = deck[currentIndex];
    choiceButtons.forEach((btn, idx) => {
        btn.disabled = true;
        if (idx === item.answer) {
            btn.classList.add("is-correct");
        } else if (idx === selectedIdx) {
            btn.classList.add("is-wrong");
        } else {
            btn.classList.add("is-dimmed");
        }
    });
}

function handleAnswer(selectedIdx) {
    if (answered) return;
    answered = true;
    stopTimer();
    renderTimerDisplay();

    const item = deck[currentIndex];
    const isCorrect = selectedIdx === item.answer;
    const pickedBtn = choiceButtons[selectedIdx];
    if (pickedBtn) pickedBtn.classList.add("is-picked");

    if (isCorrect) {
        rightCount += 1;
        const speedBonus = Math.max(0, timeLeft * 5);
        points += 100 + speedBonus;
        playCue("correct");
        launchRightAnswerConfetti(pickedBtn);
        feedbackTextEl.textContent = `Correct! ${item.explanation}`;
    } else {
        wrongCount += 1;
        playCue("wrong");
        feedbackTextEl.textContent = `Not quite. ${item.explanation}`;
    }

    updateHud();
    lockChoices(selectedIdx);
    nextBtn.textContent = currentIndex < deck.length - 1 ? "Next" : "See Leaderboard";
    nextBtn.classList.remove("hidden");
}

function handleTimeout() {
    if (answered) return;
    answered = true;
    wrongCount += 1;
    playCue("wrong");

    const item = deck[currentIndex];
    updateHud();
    lockChoices(-1);
    feedbackTextEl.textContent = `Time's up. ${item.explanation}`;
    nextBtn.textContent = currentIndex < deck.length - 1 ? "Next" : "See Leaderboard";
    nextBtn.classList.remove("hidden");
}

function goNext() {
    if (currentIndex < deck.length - 1) {
        currentIndex += 1;
        renderQuestion();
    } else {
        finishQuiz();
    }
}

function renderLeaderboardRows(rows) {
    if (!leaderboardListEl) return;

    if (!rows.length) {
        leaderboardListEl.innerHTML = `<li class="qz-leaderboard-empty">No scores recorded yet.</li>`;
        return;
    }

    const activeUid = auth.currentUser?.uid;

    leaderboardListEl.innerHTML = rows
        .map((row, index) => {
            const isMe = activeUid && row.uid === activeUid ? " is-me" : "";
            const safeName = String(row.name || "Student").replace(/</g, "&lt;");
            const accuracy = `${row.rawScore ?? row.rightCount ?? row.score ?? 0}/${row.total ?? 10}`;
            const pts = `${row.points ?? 0} pts`;

            return `
                <li class="qz-leaderboard-row${isMe}">
                    <span>#${index + 1} <strong>${safeName}</strong> <span class="qz-leaderboard-empty">(${accuracy})</span></span>
                    <span class="qz-leaderboard-pts">${pts}</span>
                </li>
            `;
        })
        .join("");
}

async function refreshLeaderboard() {
    if (!leaderboardListEl) return;
    try {
        const rows = await fetchLeaderboard(10);
        renderLeaderboardRows(rows);
    } catch (err) {
        console.error("Failed to load leaderboard:", err);
        leaderboardListEl.innerHTML = `<li class="qz-leaderboard-empty">Unable to load leaderboard right now.</li>`;
    }
}

async function finishQuiz() {
    stopTimer();
    quizCompleted = true;
    stageEl.classList.add("hidden");
    resultsEl.classList.remove("hidden");

    resultsScoreEl.textContent = `${rightCount} / ${deck.length}`;
    resultsMsgEl.innerHTML =
        `<span class="qz-count-correct">Right: ${rightCount}</span>` +
        `<span class="qz-count-divider" aria-hidden="true"> | </span>` +
        `<span class="qz-count-wrong">Wrong: ${wrongCount}</span>` +
        `<span class="qz-results-total"> · Total: ${points} pts</span>`;
    resultsMsgEl.setAttribute("aria-label", `Right: ${rightCount}. Wrong: ${wrongCount}. Total: ${points} points.`);

    if (leaderboardListEl) {
        leaderboardListEl.innerHTML = `<li class="qz-leaderboard-empty">Saving score to leaderboard...</li>`;
    }

    try {
        const result = await saveQuizScore({
            rawScore: rightCount,
            points,
            total: deck.length,
            rightCount,
            wrongCount
        });

        if (result.saved || result.reason === "already-submitted") {
            onSubmitted(result.entry || null);
        }
    } catch (err) {
        console.error("Failed to save quiz score:", err);
    }

    await refreshLeaderboard();
}

// --- Cleanup ---

function handleQuizBeforeUnload(event) {
    if (!isQuizNavigationLocked()) return;
    event.preventDefault();
    event.returnValue = "";
}

function cleanup() {
    stopTimer();
    if (confettiRaf) {
        cancelAnimationFrame(confettiRaf);
        confettiRaf = null;
    }
    const canvas = document.getElementById("qz-confetti-canvas");
    if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    confettiParticles = [];
}

// --- setup / show / hide ---

//   onClose()  called when the completed quiz returns to Justify
export function setupQuizView({ onClose, onSubmitted: handleSubmitted }) {
    onSubmitted = typeof handleSubmitted === "function" ? handleSubmitted : () => {};

    // cache DOM refs
    lobbyEl = document.getElementById("qz-lobby");
    stageEl = document.getElementById("qz-stage");
    resultsEl = document.getElementById("qz-results");

    startBtn = document.getElementById("qz-start-btn");
    nextBtn = document.getElementById("qz-next-btn");
    lobbyStatusEl = document.getElementById("qz-lobby-status");

    toggleShuffleEl = document.getElementById("qz-toggle-shuffle");

    statusPillEl = document.getElementById("qz-status-pill");
    scoreLiveEl = document.getElementById("qz-score-live");
    timerPillEl = document.getElementById("qz-timer-pill");
    timerTextEl = document.getElementById("qz-timer-text");
    timerFillEl = document.getElementById("qz-timer-fill");

    stepLabelEl = document.getElementById("qz-question-step");
    questionTextEl = document.getElementById("qz-question-text");
    choiceButtons = Array.from(document.querySelectorAll(".qz-choice"));
    feedbackTextEl = document.getElementById("qz-feedback-text");

    resultsScoreEl = document.getElementById("qz-results-score");
    resultsMsgEl = document.getElementById("qz-results-msg");
    leaderboardListEl = document.getElementById("qz-leaderboard-list");
    leaderboardCountEl = document.getElementById("qz-leaderboard-count");

    // Ask for confirmation if the browser tries to unload an unfinished quiz.
    window.addEventListener("beforeunload", handleQuizBeforeUnload);

    // back to home from results
    document.getElementById("quiz-back-to-home")?.addEventListener("click", () => {
        cleanup();
        onClose();
    });

    startBtn?.addEventListener("click", startQuiz);
    nextBtn?.addEventListener("click", goNext);

    choiceButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.choice);
            handleAnswer(idx);
        });
    });
}

export function showQuizView() {
    const view = document.getElementById("quiz-view");

    // A blocked route transition can send the router back to this route.
    // Keep the current question and timer intact instead of resetting the view.
    if (quizOpen) {
        view.classList.remove("is-away");
        document.body.classList.add("quiz-open");
        return;
    }

    quizOpen = true;
    quizCompleted = false;
    view.classList.remove("is-away");
    document.body.classList.add("quiz-open");

    // pause the podcast automatically
    if (playerIsPlaying()) {
        togglePlayer();
    }

    // show lobby, reset state
    lobbyEl.classList.remove("hidden");
    stageEl.classList.add("hidden");
    resultsEl.classList.add("hidden");
    startBtn?.classList.remove("hidden");
    if (startBtn) startBtn.disabled = false;
    lobbyStatusEl?.classList.add("hidden");
    if (lobbyStatusEl) lobbyStatusEl.textContent = "";

    statusPillEl.textContent = `${questions.length} Questions`;
    statusPillEl.removeAttribute("aria-label");
    timeLeft = SECONDS_PER_QUESTION;
    renderTimerDisplay();
}

export function hideQuizView() {
    const view = document.getElementById("quiz-view");
    view.classList.add("is-away");
    document.body.classList.remove("quiz-open");
    cleanup();
    quizOpen = false;
    quizCompleted = false;
}

// Navigation is blocked from the moment the quiz opens until results are shown.
export function isQuizNavigationLocked() {
    return quizOpen && !quizCompleted;
}
