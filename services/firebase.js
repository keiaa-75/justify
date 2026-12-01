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
    setDoc,
    getDoc,
    collection,
    query,
    orderBy,
    limit,
    getDocs,
    onSnapshot,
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
export const db = getFirestore(app);

export const ALLOWED_DOMAIN = "cvsu.edu.ph";

// ui-level check only; the firestore security rules do the real enforcement

export async function getQuizScoreEntry(uid = auth.currentUser?.uid) {
    if (!uid) return null;
    const snap = await getDoc(doc(db, LEADERBOARD_COLLECTION, uid));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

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

export async function hasSubmittedQuizScore(uid = auth.currentUser?.uid) {
    if (!uid) return false;
    const snap = await getDoc(doc(db, LEADERBOARD_COLLECTION, uid));
    return snap.exists();
}

// Saves final score once per user (no retakes overwriting/duplicating)
export async function saveQuizScore({ score, total, rightCount, wrongCount, points }) {
    const user = auth.currentUser;
    if (!user || !isAllowedUser(user)) return { saved: false, reason: "not-allowed" };

    const userRef = doc(db, LEADERBOARD_COLLECTION, user.uid);
    const existing = await getDoc(userRef);
    if (existing.exists()) {
        return { saved: false, reason: "already-submitted", entry: existing.data() };
    }

    const displayName =
        user.displayName?.trim() ||
        user.email.split("@")[0];

    const payload = {
        uid: user.uid,
        name: displayName,
        photoURL: user.photoURL || "",
        email: user.email,
        score,
        points: points ?? score * 100,
        total,
        rightCount,
        wrongCount,
        submittedAt: serverTimestamp()
    };

    await setDoc(userRef, payload);
    return { saved: true, entry: payload };
}

function mapLeaderboardDocs(snap) {
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchLeaderboard(maxRows = 20) {
    const q = query(
        collection(db, LEADERBOARD_COLLECTION),
        orderBy("points", "desc"),
        limit(maxRows)
    );
    const snap = await getDocs(q);
    return mapLeaderboardDocs(snap);
}

export function watchLeaderboard(callback, onError, maxRows = 20) {
    const q = query(
        collection(db, LEADERBOARD_COLLECTION),
        orderBy("points", "desc"),
        limit(maxRows)
    );
    return onSnapshot(
        q,
        (snap) => callback(mapLeaderboardDocs(snap)),
        (err) => {
            if (onError) onError(err);
        }
    );
}
