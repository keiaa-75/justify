// Shared application state. The app coordinator owns updates; views read the state.
const state = {
    currentEpisode: null,
    savedItems: [],
    user: null,
    authStatus: "checking", // checking | authenticated | unauthenticated
    isPlaying: false,
    searchQuery: "",
};

export function getState() {
    return state;
}

export function setState(partial) {
    Object.assign(state, partial);
}
