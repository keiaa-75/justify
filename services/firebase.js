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
    serverTimestamp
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
