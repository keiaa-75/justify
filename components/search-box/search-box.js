// the search field and its self-typing placeholder
const placeholderPhrases = [
    "What do you want to listen to?",
    "Search Episodes, Group Members, or Playlists...",
    "Find podcasts or albums...",
];

let searchInput = null;
let clearSearchBtn = null;
let phraseIndex = 0;
let charIndex = 0;
let isDeleting = false;
let typingTimeout;
let blinkInterval;
let searchDebounceTimer;

//   onSearch(query)  the user typed (lowercase, trimmed, may be empty)
//   onClear()        the clear button was pressed
export function setupSearchBox({ onSearch, onClear }) {
    searchInput = document.getElementById("search-input");
    clearSearchBtn = document.getElementById("clear-search");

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

        clearSearchBtn.classList.toggle("hidden", query.length === 0);

        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => onSearch(query), 250);
    });

    clearSearchBtn.addEventListener("click", onClear);
}

export function resetSearchBox() {
    clearTimeout(searchDebounceTimer);
    searchInput.value = "";
    clearSearchBtn.classList.add("hidden");
    restartTypewriter();
}

export function focusSearchBox() {
    searchInput.focus();
}

function stopTypewriter(clearPlaceholder = false) {
    clearTimeout(typingTimeout);
    clearInterval(blinkInterval);
    if (clearPlaceholder) {
        searchInput.placeholder = "";
    }
}

function restartTypewriter() {
    if (document.activeElement === searchInput || searchInput.value.trim() !== "") {
        return;
    }
    stopTypewriter(false);
    charIndex = 0;
    isDeleting = false;
    typingTimeout = setTimeout(playTypewriter, 100);
}

function playTypewriter() {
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
