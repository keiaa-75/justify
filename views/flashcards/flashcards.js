import { flashcards as deck } from "../../data/flashcards.js";
import { setHeartState } from "../../components/heart-button/heart-button.js";

let order = shuffledOrder();
let position = 0;
let flipped = false;
let handlers = {};

function shuffledOrder() {
    const result = deck.map((_card, index) => index);
    for (let i = result.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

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
    const percent = ((position + 1) / order.length) * 100;

    document.getElementById("flashcard-counter").textContent = `CARD ${position + 1} OF ${order.length}`;
    document.getElementById("flashcard-deck-size").textContent = `${deck.length} cards in this set`;
    document.getElementById("flashcard-question").textContent = current.question;
    document.getElementById("flashcard-answer").textContent = current.answer;
    document.getElementById("flashcards-progress-fill").style.width = `${percent}%`;
    document.getElementById("flashcards-progress").setAttribute("aria-valuemax", String(deck.length));
    document.getElementById("flashcards-progress").setAttribute("aria-valuenow", String(position + 1));
    document.getElementById("flashcard-previous").disabled = position === 0;
    document.getElementById("flashcard-next").disabled = position === order.length - 1;
    setHeartState(
        document.getElementById("flashcard-save"),
        Boolean(handlers.isSaved?.("flashcard", current.id))
    );
    setFlipped(false);
    card.focus({ preventScroll: true });
}

export function refreshFlashcardSavedState() {
    const current = currentCard();
    if (!current) return;
    setHeartState(
        document.getElementById("flashcard-save"),
        Boolean(handlers.isSaved?.("flashcard", current.id))
    );
}

function finishSession() {
    document.getElementById("flashcards-study-area").classList.add("hidden");
    document.getElementById("flashcards-complete").classList.remove("hidden");
    document.getElementById("flashcards-total-count").textContent = String(deck.length);
    document.getElementById("flashcard-counter").textContent = "DECK COMPLETE";
    document.getElementById("flashcard-deck-size").textContent = `${deck.length} cards reviewed`;
    document.getElementById("flashcards-progress-fill").style.width = "100%";
    document.getElementById("flashcards-progress").setAttribute("aria-valuemax", String(deck.length));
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

function resetStudy() {
    order = shuffledOrder();
    position = 0;
    document.getElementById("flashcards-complete").classList.add("hidden");
    document.getElementById("flashcards-study-area").classList.remove("hidden");
    renderCard();
}

export function setupFlashcardsView(settings = {}) {
    handlers = settings;
    document.getElementById("flashcards-back").addEventListener("click", handlers.onBack || (() => {}));
    document.getElementById("flashcard-save").addEventListener("click", () => {
        const current = currentCard();
        const saved = handlers.onToggleSaved?.("flashcard", current.id);
        if (typeof saved === "boolean") {
            setHeartState(document.getElementById("flashcard-save"), saved);
        }
    });
    document.getElementById("flashcard-card").addEventListener("click", () => setFlipped(!flipped));
    document.getElementById("flashcard-previous").addEventListener("click", () => {
        if (position > 0) {
            position -= 1;
            renderCard();
        }
    });
    document.getElementById("flashcard-next").addEventListener("click", advance);
    document.getElementById("flashcards-shuffle").addEventListener("click", resetStudy);
    document.getElementById("flashcards-study-again").addEventListener("click", resetStudy);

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

export function showFlashcardsView(cardId = null) {
    document.body.dataset.view = "flashcards";

    if (cardId) {
        const target = deck.findIndex((card) => card.id === cardId);
        if (target >= 0) {
            order = [target, ...order.filter((index) => index !== target)];
            position = 0;
            document.getElementById("flashcards-complete").classList.add("hidden");
            document.getElementById("flashcards-study-area").classList.remove("hidden");
        }
    }

    renderCard();
    document.querySelector(".main-content")?.scrollTo(0, 0);
}
