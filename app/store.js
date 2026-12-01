// Shared application state. The app coordinator owns updates; views read the state.
const state = {
    currentEpisode: null,
    savedEpisodes: [],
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
