import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
/**
 * Initializes Firebase services if not already initialized.
 * Returns core service instances.
 */
export function initializeFirebase() {
    let firebaseApp;
    if (!getApps().length) {
        try {
            firebaseApp = initializeApp(firebaseConfig);
        }
        catch (e) {
            console.error("Firebase initialization error:", e);
            firebaseApp = getApp();
        }
    }
    else {
        firebaseApp = getApp();
    }
    return {
        firebaseApp,
        auth: getAuth(firebaseApp),
        firestore: getFirestore(firebaseApp)
    };
}
