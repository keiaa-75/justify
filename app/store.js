// a tiny reactive store: plain state with subscribers.
// views and components subscribe to the keys they care about and
// re-render when those keys change. no build step, no magic.
const state = {
    currentEpisode: null,
    savedEpisodes: [],
    user: null,
    authStatus: "checking", // checking | authenticated | unauthenticated
    isPlaying: false,
    searchQuery: "",
};

const subscribers = new Map(); // key -> Set<callback>

export function getState() {
    return state;
}

export function setState(partial) {
    Object.assign(state, partial);
    const changed = Object.keys(partial);
    for (const key of changed) {
        const set = subscribers.get(key);
        if (set) {
            for (const cb of set) cb(state[key]);
        }
    }
    const all = subscribers.get("*");
    if (all) {
        for (const cb of all) cb(state);
    }
}

export function subscribe(key, cb) {
    if (!subscribers.has(key)) subscribers.set(key, new Set());
    subscribers.get(key).add(cb);
    return () => {
        const set = subscribers.get(key);
        if (set) set.delete(cb);
    };
}
