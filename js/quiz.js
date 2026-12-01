import {
    auth,
    watchAuth,
    isAllowedUser,
    saveQuizScore,
    fetchLeaderboard
} from "./firebase.js";

const SECONDS_PER_QUESTION = 20;

const questions = [
    {
        question: "It means giving each person what he or she deserves or is due.",
        choices: [
            "Justice",
            "Fairness",
            "Utilitarianism",
            "Egalitarianism"
        ],
        answer: 0,
        explanation: "Giving each person what they are owed or deserve is the core definition of justice."
    },
    {
        question: "A principle of justice stating that equals should be treated equally and unequally",
        choices: [
            "Principle of Equality",
            "Equity",
            "Meritocracy",
            "Fairness"
        ],
        answer: 0,
        explanation: "This principle treats alike cases alike while accounting for relevant differences."
    },
    {
        question: "It refers to the extent to which society’s institutions ensure that benefits and burdens are distributed fairly among members.",
        choices: [
            "Retributive Justice",
            "Distributive Justice",
            "Social Contract",
            "Equity"
        ],
        answer: 1,
        explanation: "Distributive justice deals with how societal benefits and burdens are shared out.."
    },
    {
        question: "It refers to punishments or penalties that are fair and just according to the crime committed.",
        choices: [
            "Compensatory Justice",
            "Retributive Justice",
            "Deterrence",
            "Social Contract"
        ],
        answer: 1,
        explanation: "Retributive justice focuses on proportionate punishment for wrongdoing."
    },
    {
        question: "It refers to the extent to which people are fairly compensated for injuries they have suffered.",
        choices: [
            "Retributive Justice",
            "Restitution",
            "Compensatory Justice",
            "Retributive Justice"
        ],
        answer: 2,
        explanation: "Compensatory justice centers on restoring or making up for harm done to someone."
    },
    {
        question: "It is concerned with the fair allocation of resources among diverse members of a community.",
        choices: [
            "Economic Egalitarianism",
            "Allocation",
            "Distributive Justice",
            "Restitution"
        ],
        answer: 2,
        explanation: "Fairly dividing resources across a group or community falls under distributive justice."
    },
    {
        question: "A political doctrine that holds that all people should be treated as equals from birth.",
        choices: [
            "Democracy",
            "Liberalism",
            "Distributive Justice",
            "Egalitarianism"
        ],
        answer: 3,
        explanation: "Egalitarianism is the political doctrine of fundamental human equality."
    },
    {
        question: "This type of Egalitarianism focuses on equal access to economic resources in terms of economic power, wealth, and contribution.",
        choices: [
            "Educational Egalitarianism",
            "Legal Egalitarianism",
            "Moral Egalitarianism",
            "Economic Egalitarianism"
        ],
        answer: 3,
        explanation: "It specifically targets wealth, economic power, and material resources."
    },
    {
        question: "This type of Egalitarianism states that all individuals are entitled to equal respect and that all human persons are equal in fundamental worth or moral status.",
        choices: [
            "Moral Egalitarianism",
            "Legal Egalitarianism",
            "Economic Egalitarianism",
            "Educational Egalitarianism"
        ],
        answer: 0,
        explanation: "Moral egalitarianism rests on equal human dignity, worth, and moral standing.."
    },
    {
        question: "This type of Egalitarianism means that each individual is subject to the same laws, with no individual or group having special legal privileges.",
        choices: [
            "Legal Egalitarianism",
            "Moral Egalitarianism",
            "Economic Egalitarianism",
            "Educational Egalitarianism"
        ],
        answer: 0,
        explanation: "Legal egalitarianism means equal treatment and standing under the law for everyone."
    }
];

const lobbyEl = document.getElementById("qz-lobby");
const stageEl = document.getElementById("qz-stage");
const resultsEl = document.getElementById("qz-results");

const startBtn = document.getElementById("qz-start-btn");
const nextBtn = document.getElementById("qz-next-btn");

const toggleTimerEl = document.getElementById("qz-toggle-timer");
const toggleShuffleEl = document.getElementById("qz-toggle-shuffle");

const statusPillEl = document.getElementById("qz-status-pill");
const scoreLiveEl = document.getElementById("qz-score-live");
const timerPillEl = document.getElementById("qz-timer-pill");
const timerTextEl = document.getElementById("qz-timer-text");
const timerFillEl = document.getElementById("qz-timer-fill");

const stepLabelEl = document.getElementById("qz-question-step");
const questionTextEl = document.getElementById("qz-question-text");
const choiceButtons = Array.from(document.querySelectorAll(".qz-choice"));
const feedbackTextEl = document.getElementById("qz-feedback-text");

const resultsScoreEl = document.getElementById("qz-results-score");
const resultsMsgEl = document.getElementById("qz-results-msg");
const leaderboardListEl = document.getElementById("qz-leaderboard-list");
const leaderboardCountEl = document.getElementById("qz-leaderboard-count");

let deck = [];
let currentIndex = 0;
let rightCount = 0;
let wrongCount = 0;
let points = 0;
let answered = false;
let timeLeft = SECONDS_PER_QUESTION;
let timerInterval = null;
let currentUser = null;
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
    const timerOn = !toggleTimerEl || toggleTimerEl.checked;
    const isLow = timerOn && !answered && timeLeft <= 6 && timeLeft > 0;

    if (!timerOn) {
        timerPillEl.classList.add("is-off");
        timerPillEl.classList.remove("is-urgent");
        timerTextEl.textContent = "OFF";
        if (timerFillEl) {
            timerFillEl.style.width = "100%";
            timerFillEl.classList.remove("is-urgent");
        }
        return;
    }

    timerPillEl.classList.remove("is-off");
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
    const timerOn = !toggleTimerEl || toggleTimerEl.checked;
    renderTimerDisplay();

    if (!timerOn) return;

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
    statusPillEl.textContent = `✓ ${rightCount}  ✕ ${wrongCount}`;
    scoreLiveEl.textContent = `${points} pts`;
}

function startQuiz() {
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
        const timerOn = !toggleTimerEl || toggleTimerEl.checked;
        const speedBonus = timerOn ? Math.max(0, timeLeft * 5) : 0;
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

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function renderLeaderboardRows(rows) {
    if (!leaderboardListEl) return;

    if (leaderboardCountEl) {
        leaderboardCountEl.textContent = rows.length
            ? `${rows.length} ${rows.length === 1 ? "player" : "players"}`
            : "";
    }

    if (!rows.length) {
        leaderboardListEl.innerHTML = `<li class="qz-leaderboard-empty">No scores recorded yet.</li>`;
        return;
    }

    const activeUid = currentUser?.uid || auth.currentUser?.uid;

    leaderboardListEl.innerHTML = rows
        .map((row, index) => {
            const isMe = activeUid && row.uid === activeUid ? " is-me" : "";
            const rawName = String(row.name || "Student").trim();
            const safeName = escapeHtml(rawName);
            const initial = escapeHtml((rawName[0] || "S").toUpperCase());
            const safePhoto = row.photoURL ? escapeHtml(row.photoURL) : "";
            const pts = `${Number(row.points ?? 0)} pts`;

            const avatarHtml = safePhoto
                ? `<span class="qz-leaderboard-avatar"><img src="${safePhoto}" alt="" referrerpolicy="no-referrer" /></span>`
                : `<span class="qz-leaderboard-avatar">${initial}</span>`;

            return `
                <li class="qz-leaderboard-row${isMe}">
                    <span class="qz-leaderboard-rank">#${index + 1}</span>
                    <div class="qz-leaderboard-player">
                        ${avatarHtml}
                        <span class="qz-leaderboard-name">${safeName}</span>
                    </div>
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
    stageEl.classList.add("hidden");
    resultsEl.classList.remove("hidden");

    resultsScoreEl.textContent = `${rightCount} / ${deck.length}`;
    resultsMsgEl.textContent = `Total: ${points} pts`;

    if (leaderboardListEl) {
        leaderboardListEl.innerHTML = `<li class="qz-leaderboard-empty">Loading leaderboard...</li>`;
    }

    try {
        if (currentUser && isAllowedUser(currentUser)) {
            await saveQuizScore({
                score: rightCount,
                points,
                total: deck.length,
                rightCount,
                wrongCount
            });
        }
    } catch (err) {
        console.error("Failed to save quiz score:", err);
    }

    await refreshLeaderboard();
}

// --- Event Listeners ---
startBtn?.addEventListener("click", startQuiz);
nextBtn?.addEventListener("click", goNext);

toggleTimerEl?.addEventListener("change", () => {
    if (!stageEl.classList.contains("hidden") && !answered) {
        startTimer();
    } else {
        renderTimerDisplay();
    }
});

choiceButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.choice);
        handleAnswer(idx);
    });
});

watchAuth((user) => {
    currentUser = user;
});

statusPillEl.textContent = `${questions.length} Questions`;
renderTimerDisplay();

