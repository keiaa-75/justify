import { questions } from "../../data/quiz-questions.js";

const deck = questions.map((item, index) => ({
    id: index,
    question: item.question,
    answer: item.choices[item.answer],
    explanation: item.explanation
}));

let backHandler = () => {};
let order = deck.map((card) => card.id);
let position = 0;
let known = new Set();
let flipped = false;

function currentCard() {
    return deck[order[position]];
}

function setFlipped(value) {
    flipped = value;
    const card = document.getElementById("flashcard-card");
    card.classList.toggle("is-flipped", flipped);
    const current = currentCard();
    card.setAttribute(
        "aria-label",
        flipped
            ? `Answer: ${current.answer}. Activate to return to the question.`
            : `Question: ${current.question}. Activate to reveal the answer.`
    );
}

function renderCard() {
    const card = document.getElementById("flashcard-card");
    const current = currentCard();
    const mastered = known.size;
    const percent = ((position + 1) / order.length) * 100;

    document.getElementById("flashcard-counter").textContent = `CARD ${position + 1} OF ${order.length}`;
    document.getElementById("flashcard-known-count").textContent = `${mastered} mastered`;
    document.getElementById("flashcard-question").textContent = current.question;
    document.getElementById("flashcard-answer").textContent = current.answer;
    document.getElementById("flashcard-explanation").textContent = current.explanation;
    document.getElementById("flashcards-progress-fill").style.width = `${percent}%`;
    document.getElementById("flashcards-progress").setAttribute("aria-valuenow", String(position + 1));
    document.getElementById("flashcard-previous").disabled = position === 0;
    document.getElementById("flashcard-next").disabled = position === order.length - 1;
    document.getElementById("flashcard-known").classList.toggle("is-marked", known.has(current.id));
    setFlipped(false);
    card.focus({ preventScroll: true });
}

function finishSession() {
    document.getElementById("flashcards-study-area").classList.add("hidden");
    document.getElementById("flashcards-complete").classList.remove("hidden");
    document.getElementById("flashcards-complete-count").textContent = String(known.size);
    document.getElementById("flashcards-total-count").textContent = String(deck.length);
    document.getElementById("flashcard-counter").textContent = "SESSION COMPLETE";
    document.getElementById("flashcard-known-count").textContent = `${known.size} mastered`;
    document.getElementById("flashcards-progress-fill").style.width = "100%";
    document.getElementById("flashcards-progress").setAttribute("aria-valuenow", String(deck.length));
}

function advance() {
    if (position < order.length - 1) {
        position += 1;
        renderCard();
    } else {
        finishSession();
    }
}

function markKnown() {
    known.add(currentCard().id);
    advance();
}

function resetStudy(shuffle = false) {
    order = deck.map((card) => card.id);
    if (shuffle) {
        for (let i = order.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
    }
    position = 0;
    known = new Set();
    document.getElementById("flashcards-complete").classList.add("hidden");
    document.getElementById("flashcards-study-area").classList.remove("hidden");
    renderCard();
}

export function setupFlashcardsView({ onBack }) {
    backHandler = onBack || (() => {});
    document.getElementById("flashcards-back").addEventListener("click", backHandler);
    document.getElementById("flashcard-card").addEventListener("click", () => setFlipped(!flipped));
    document.getElementById("flashcard-review").addEventListener("click", advance);
    document.getElementById("flashcard-known").addEventListener("click", markKnown);
    document.getElementById("flashcard-previous").addEventListener("click", () => {
        if (position > 0) {
            position -= 1;
            renderCard();
        }
    });
    document.getElementById("flashcard-next").addEventListener("click", advance);
    document.getElementById("flashcards-shuffle").addEventListener("click", () => resetStudy(true));
    document.getElementById("flashcards-study-again").addEventListener("click", () => resetStudy(false));

    document.getElementById("flashcard-card").addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft" && position > 0) {
            event.preventDefault();
            position -= 1;
            renderCard();
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            advance();
        }
    });
    renderCard();
}

export function showFlashcardsView() {
    document.body.dataset.view = "flashcards";
    document.querySelector(".main-content")?.scrollTo(0, 0);
}
