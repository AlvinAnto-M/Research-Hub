import { // Import Auth type for type hinting
signInAnonymously, createUserWithEmailAndPassword, signInWithEmailAndPassword,
// Assume getAuth and app are initialized elsewhere
 } from 'firebase/auth';
/** Initiate anonymous sign-in (non-blocking). */
export function initiateAnonymousSignIn(authInstance) {
    // CRITICAL: Call signInAnonymously directly. Do NOT use 'await signInAnonymously(...)'.
    signInAnonymously(authInstance);
    // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}
/** Initiate email/password sign-up (non-blocking). */
export function initiateEmailSignUp(authInstance, email, password) {
    // CRITICAL: Call createUserWithEmailAndPassword directly. Do NOT use 'await createUserWithEmailAndPassword(...)'.
    createUserWithEmailAndPassword(authInstance, email, password);
    // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}
/** Initiate email/password sign-in (non-blocking). */
export function initiateEmailSignIn(authInstance, email, password) {
    // CRITICAL: Call signInWithEmailAndPassword directly. Do NOT use 'await signInWithEmailAndPassword(...)'.
    signInWithEmailAndPassword(authInstance, email, password);
    // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}
