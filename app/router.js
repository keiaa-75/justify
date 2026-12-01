// a small hash-based router. no build step, no external dependency.
//
// routes are registered with addRoute(path, handler):
//   addRoute("/", () => showHome())
//   addRoute("/episode/:id", (params) => showEpisode(params.id))
//
// the current route is read from location.hash, e.g. "#/", "#/episode/ep3".
// navigating sets location.hash, which the browser treats as a history entry,
// so the back button works naturally. hashchange drives navigation.

const routes = [];

export function addRoute(path, handler) {
    routes.push({ path, handler });
}

export function navigate(path) {
    location.hash = path;
}

function splitPath(p) {
    return p.slice(1).split("/").filter(Boolean);
}

// match a hash like "#/episode/ep3" against a pattern like "/episode/:id"
// returns { id: "ep3" } or null when nothing matches.
function match(hash, pattern) {
    const h = splitPath(hash);
    const p = splitPath(pattern);
    if (h.length !== p.length) return null;
    const params = {};
    for (let i = 0; i < p.length; i++) {
        if (p[i].startsWith(":")) {
            params[p[i].slice(1)] = h[i];
        } else if (p[i] !== h[i]) {
            return null;
        }
    }
    return params;
}

export function start() {
    function dispatch() {
        const hash = location.hash || "#/";
        for (const route of routes) {
            const params = match(hash, route.path);
            if (params !== null) {
                route.handler(params);
                return;
            }
        }
        // nothing matched: go home
        location.hash = "#/";
    }
    window.addEventListener("hashchange", dispatch);
    dispatch();
}
