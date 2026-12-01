// a horizontally scrolling row with arrow buttons.
// works on any .carousel-wrapper that holds a .cards-track and the two arrows
const SCROLL_STEP = 480;

function syncArrows(wrapper, track, prevBtn, nextBtn) {
    const hasOverflow = track.scrollWidth > track.clientWidth + 2;
    const atStart = track.scrollLeft <= 5;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;

    prevBtn.classList.toggle("visible", hasOverflow && !atStart);
    nextBtn.classList.toggle("hidden", !hasOverflow || atEnd);

    wrapper.classList.toggle("no-overflow", !hasOverflow);
    wrapper.classList.toggle("can-scroll-left", hasOverflow && !atStart);
    wrapper.classList.toggle("can-scroll-right", hasOverflow && !atEnd);
}

// wires up one carousel and returns functions to change its cards
export function setupCarousel(wrapper) {
    const track = wrapper.querySelector(".cards-track");
    const prevBtn = wrapper.querySelector(".prev-arrow");
    const nextBtn = wrapper.querySelector(".next-arrow");
    const sync = () => syncArrows(wrapper, track, prevBtn, nextBtn);
    let revealTimer;

    track.addEventListener("scroll", sync);
    prevBtn.addEventListener("click", () => {
        track.scrollBy({ left: -SCROLL_STEP, behavior: "smooth" });
    });
    nextBtn.addEventListener("click", () => {
        track.scrollBy({ left: SCROLL_STEP, behavior: "smooth" });
    });

    return {
        setCards(cards) {
            track.replaceChildren(...cards);
            sync();
            // check again once the browser has laid the cards out
            requestAnimationFrame(sync);
        },

        // replays the pop-in animation on every card
        animateCards() {
            clearTimeout(revealTimer);
            revealTimer = setTimeout(() => {
                Array.from(track.children).forEach((card, index) => {
                    card.classList.remove("search-reveal");
                    void card.offsetWidth;
                    card.style.animationDelay = `${Math.min(index * 45, 270)}ms`;
                    card.classList.add("search-reveal");
                });
            }, 0);
        }
    };
}
