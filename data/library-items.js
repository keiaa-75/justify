import { episodesData } from "./episodes.js";
import { figuresData } from "./figures.js";
import { membersData } from "./members.js";
import { flashcards } from "./flashcards.js";

const sources = {
    episode: episodesData,
    figure: figuresData,
    profile: membersData,
    flashcard: flashcards
};

export function resolveLibraryItem(savedItem) {
    if (!savedItem || !sources[savedItem.type]) return null;
    const item = sources[savedItem.type].find((entry) => entry.id === savedItem.id);
    if (!item) return null;

    if (savedItem.type === "episode") {
        return {
            ...savedItem,
            title: item.title,
            subtitle: item.speaker,
            typeLabel: "Episode",
            image: item.cover,
            icon: "headphones"
        };
    }

    if (savedItem.type === "figure") {
        return {
            ...savedItem,
            title: item.name,
            subtitle: `${item.role}${item.years ? ` · ${item.years}` : ""}`,
            typeLabel: "Historical figure",
            image: item.avatar,
            icon: "history_edu"
        };
    }

    if (savedItem.type === "profile") {
        return {
            ...savedItem,
            title: item.name,
            subtitle: item.role,
            typeLabel: "Profile",
            image: item.avatar,
            icon: "person"
        };
    }

    return {
        ...savedItem,
        title: item.question,
        subtitle: item.answer,
        typeLabel: "Flashcard",
        image: "",
        icon: "auto_stories"
    };
}

export function resolveLibraryItems(savedItems = []) {
    return savedItems.map(resolveLibraryItem).filter(Boolean);
}
