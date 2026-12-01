import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    getDoc,
    runTransaction,
    collection,
    query,
    orderBy,
    limit,
    getDocs,
    serverTimestamp,
    setDoc,
    deleteDoc,
    startAfter
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// these values identify the project and are not secrets; access is enforced by auth and security rules
const firebaseConfig = {
    apiKey: "AIzaSyAqbCccJWKbdQXDoYa7P43tHeLBQTN4wEg",
    authDomain: "ethics-justify.firebaseapp.com",
    projectId: "ethics-justify",
    storageBucket: "ethics-justify.firebasestorage.app",
    messagingSenderId: "304186342033",
    appId: "1:304186342033:web:8a2bb0a526bb2f1b431d30"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
const db = getFirestore(app);

export const ALLOWED_DOMAIN = "cvsu.edu.ph";

// ui-level check only; the firestore security rules do the real enforcement

export function isAllowedUser(user) {
    if (!user || !user.email || !user.emailVerified) return false;
    return user.email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`);
}

// popup rather than redirect: the redirect flow breaks when the site and authDomain differ
export async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    // "hd" only filters the account picker; it is a hint, not security
    provider.setCustomParameters({ hd: ALLOWED_DOMAIN, prompt: "select_account" });

    const { user } = await signInWithPopup(auth, provider);

    if (!isAllowedUser(user)) {
        const email = user.email;
        await signOut(auth);

        const error = new Error("Account is not on the allowed domain.");
        error.code = "justify/domain-not-allowed";
        error.email = email;
        throw error;
    }

    return user;
}

export function signOutUser() {
    return signOut(auth);
}

// The application owns one observer so every route shares the same auth state.
export function watchAuth(callback) {
    return onAuthStateChanged(auth, callback);
}
const LEADERBOARD_COLLECTION = "quizLeaderboard";

// Returns the signed-in student's existing result, or null when they have not submitted.
// The app uses this to hide the quiz entry point and prevent retakes.
export async function fetchQuizSubmission() {
    const user = auth.currentUser;
    if (!user || !isAllowedUser(user)) {
        throw new Error("An eligible signed-in user is required to check quiz submission status.");
    }

    const userRef = doc(db, LEADERBOARD_COLLECTION, user.uid);
    const snapshot = await getDoc(userRef);
    return snapshot.exists() ? snapshot.data() : null;
}

// Saves the raw quiz result and its computed points once per user.
// The transaction prevents simultaneous submissions from overwriting the first result.
export async function saveQuizScore({ rawScore, total, rightCount = rawScore, wrongCount = total - rawScore, points }) {
    const user = auth.currentUser;
    if (!user || !isAllowedUser(user)) return { saved: false, reason: "not-allowed" };

    if (
        !Number.isSafeInteger(rawScore) ||
        !Number.isSafeInteger(total) ||
        !Number.isSafeInteger(rightCount) ||
        !Number.isSafeInteger(wrongCount) ||
        !Number.isSafeInteger(points) ||
        total < 1 ||
        rawScore < 0 ||
        rawScore > total ||
        rightCount !== rawScore ||
        wrongCount !== total - rawScore ||
        points < 0
    ) {
        throw new TypeError("Invalid quiz score payload.");
    }

    const userRef = doc(db, LEADERBOARD_COLLECTION, user.uid);
    const displayName = (
        user.displayName?.trim() ||
        user.email.split("@")[0] ||
        "Justify learner"
    ).slice(0, 100);
    const photoURL = typeof user.photoURL === "string"
        ? user.photoURL.slice(0, 2048)
        : "";

    const payload = {
        uid: user.uid,
        name: displayName,
        photoURL,
        rawScore,
        // Keep the existing fields so current leaderboard readers remain compatible.
        score: rawScore,
        rightCount: rawScore,
        wrongCount,
        total,
        points,
        submittedAt: serverTimestamp()
    };

    return runTransaction(db, async (transaction) => {
        const existing = await transaction.get(userRef);
        if (existing.exists()) {
            return { saved: false, reason: "already-submitted", entry: existing.data() };
        }

        transaction.set(userRef, payload);
        return { saved: true, entry: payload };
    });
}

function mapLeaderboardDocs(snap) {
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchLeaderboard(maxRows = 20) {
    // Firestore rules only permit leaderboard list queries of at most 20 rows.
    // Clamp every caller here so a future view cannot accidentally exceed that cap.
    const rowLimit = Number.isFinite(maxRows)
        ? Math.min(20, Math.max(1, Math.floor(maxRows)))
        : 20;

    const q = query(
        collection(db, LEADERBOARD_COLLECTION),
        orderBy("points", "desc"),
        limit(rowLimit)
    );
    const snap = await getDocs(q);
    return mapLeaderboardDocs(snap);
}


// User Library: saved episodes, figures, profiles, and flashcards.
// Firestore is the only ongoing persistence layer for saved items.
const LIBRARY_ITEM_TYPES = new Set(["episode", "figure", "profile", "flashcard"]);
const LIBRARY_QUERY_LIMIT = 100;
const LEGACY_LIBRARY_PREFIX = "justify:library:v1:";
const LEGACY_PROFILE_PREFIX = "justify:profile-favorite:";

function requireLibraryUser(uid) {
    const user = auth.currentUser;
    if (!user || user.uid !== uid || !isAllowedUser(user)) {
        throw new Error("An eligible signed-in user is required to access Your Library.");
    }
    return user;
}

function isValidLibraryItem(type, itemId) {
    return LIBRARY_ITEM_TYPES.has(type)
        && typeof itemId === "string"
        && itemId.trim().length > 0
        && itemId.length <= 128
        && !itemId.includes("/");
}

function libraryItemReference(uid, type, itemId) {
    if (!isValidLibraryItem(type, itemId)) {
        throw new TypeError("Invalid Library item.");
    }

    return doc(db, "users", uid, "library", `${type}_${itemId}`);
}

// Reads every saved item in batches of 100, matching the Firestore list-query rule.
export async function loadLibraryItems(uid) {
    requireLibraryUser(uid);

    const library = collection(db, "users", uid, "library");
    const items = [];
    let cursor = null;

    while (true) {
        const constraints = [orderBy("savedAt", "desc"), limit(LIBRARY_QUERY_LIMIT)];
        if (cursor) constraints.push(startAfter(cursor));

        const snapshot = await getDocs(query(library, ...constraints));
        snapshot.docs.forEach((savedDoc) => {
            const data = savedDoc.data();
            if (isValidLibraryItem(data.type, data.itemId)) {
                items.push({ type: data.type, id: data.itemId });
            }
        });

        if (snapshot.docs.length < LIBRARY_QUERY_LIMIT) break;
        cursor = snapshot.docs[snapshot.docs.length - 1];
    }

    return items;
}

// Saves or refreshes one Library reference for the signed-in user.
export async function saveLibraryItem(uid, type, itemId) {
    requireLibraryUser(uid);
    const reference = libraryItemReference(uid, type, itemId);
    await setDoc(reference, {
        type,
        itemId,
        savedAt: serverTimestamp()
    });
}

// Removes one saved Library reference.
export async function removeLibraryItem(uid, type, itemId) {
    requireLibraryUser(uid);
    const reference = libraryItemReference(uid, type, itemId);
    await deleteDoc(reference);
}

// One-time import for items saved by the previous localStorage-based Library.
// After every item has reached Firestore, the old cache keys are removed. All
// subsequent saves, removals, and reads go directly through Firestore.
export async function migrateLegacyLibraryItems(uid) {
    requireLibraryUser(uid);

    let storage;
    try {
        storage = globalThis.localStorage;
    } catch {
        return 0;
    }
    if (!storage) return 0;

    const userKey = `${LEGACY_LIBRARY_PREFIX}${uid}`;
    const migrationItems = [];
    const keysToRemove = [];
    let userCacheWasReadable = false;

    try {
        const raw = storage.getItem(userKey);
        if (raw !== null) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                userCacheWasReadable = true;
                parsed.forEach((item) => {
                    if (item && isValidLibraryItem(item.type, item.id)) {
                        migrationItems.push({ type: item.type, id: item.id });
                    }
                });
            }
        }

        const legacyProfileKeys = [];
        for (let index = 0; index < storage.length; index += 1) {
            const key = storage.key(index);
            if (!key || !key.startsWith(LEGACY_PROFILE_PREFIX)) continue;
            if (storage.getItem(key) !== "true") continue;

            const parts = key.split(":");
            const kind = parts[2];
            const id = parts.slice(3).join(":");
            const type = kind === "figure" ? "figure" : kind === "member" ? "profile" : null;
            if (type && isValidLibraryItem(type, id)) {
                migrationItems.push({ type, id });
                legacyProfileKeys.push(key);
            }
        }
        keysToRemove.push(...legacyProfileKeys);
    } catch (error) {
        // Keep the old cache intact if it cannot be read safely.
        console.warn("Could not read the previous local Library cache:", error);
        return 0;
    }

    const uniqueItems = [...new Map(
        migrationItems.map((item) => [`${item.type}:${item.id}`, item])
    ).values()];

    if (uniqueItems.length > 0) {
        await Promise.all(uniqueItems.map((item) => saveLibraryItem(uid, item.type, item.id)));
    }

    // Clear only after successful Firestore writes; invalid JSON is deliberately retained.
    try {
        if (userCacheWasReadable) storage.removeItem(userKey);
        keysToRemove.forEach((key) => storage.removeItem(key));
    } catch (error) {
        console.warn("Previous Library items were synced, but old cache cleanup was incomplete:", error);
    }

    return uniqueItems.length;
}
