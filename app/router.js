// A small hash-based router. No build step or external dependency is required.
// Routes are registered with addRoute(path, handler, { public: true }).

const routes = [];
let routeGuard = null;
let dispatchCurrentRoute = null;

export function addRoute(path, handler, options = {}) {
    routes.push({
        path,
        handler,
        isPublic: options.public === true
    });
}

export function setRouteGuard(guard) {
    routeGuard = typeof guard === "function" ? guard : null;
}

export function navigate(path) {
    location.hash = path;
}

// Re-run the current route after external state changes, such as Firebase auth.
export function refresh() {
    if (dispatchCurrentRoute) dispatchCurrentRoute();
}

function splitPath(path) {
    return path.slice(1).split("/").filter(Boolean);
}

// Match a hash like "#/episode/ep3" against "/episode/:id".
function match(hash, pattern) {
    const hashParts = splitPath(hash);
    const routeParts = splitPath(pattern);
    if (hashParts.length !== routeParts.length) return null;

    const params = {};
    for (let i = 0; i < routeParts.length; i++) {
        if (routeParts[i].startsWith(":")) {
            params[routeParts[i].slice(1)] = hashParts[i];
        } else if (routeParts[i] !== hashParts[i]) {
            return null;
        }
    }

    return params;
}

export function start() {
    if (dispatchCurrentRoute) return;

    dispatchCurrentRoute = function dispatch() {
        const hash = location.hash || "#/";

        for (const route of routes) {
            const params = match(hash, route.path);
            if (params === null) continue;

            const canEnter = routeGuard
                ? routeGuard({
                    path: route.path,
                    params,
                    hash,
                    isPublic: route.isPublic
                })
                : true;

            if (canEnter === false) return;
            route.handler(params);
            return;
        }

        // Unknown routes return to Home; the guard will enforce access there.
        navigate("#/");
    };

    window.addEventListener("hashchange", dispatchCurrentRoute);
    dispatchCurrentRoute();
}
