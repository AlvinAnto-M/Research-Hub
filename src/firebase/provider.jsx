import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';
export const FirebaseContext = createContext(undefined);
export const FirebaseProvider = ({ children, firebaseApp, firestore, auth, }) => {
    const [userAuthState, setUserAuthState] = useState({
        user: null,
        isUserLoading: true,
        userError: null,
    });
    useEffect(() => {
        if (!auth) {
            setUserAuthState({ user: null, isUserLoading: false, userError: new Error("Auth service not provided.") });
            return;
        }
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            setUserAuthState({ user: firebaseUser, isUserLoading: false, userError: null });
        }, (error) => {
            console.error("FirebaseProvider: onAuthStateChanged error:", error);
            setUserAuthState({ user: null, isUserLoading: false, userError: error });
        });
        return () => unsubscribe();
    }, [auth]);
    const contextValue = useMemo(() => {
        const servicesAvailable = !!(firebaseApp && firestore && auth);
        return {
            areServicesAvailable: servicesAvailable,
            firebaseApp: servicesAvailable ? firebaseApp : null,
            firestore: servicesAvailable ? firestore : null,
            auth: servicesAvailable ? auth : null,
            user: userAuthState.user,
            isUserLoading: userAuthState.isUserLoading,
            userError: userAuthState.userError,
        };
    }, [firebaseApp, firestore, auth, userAuthState]);
    return (<FirebaseContext.Provider value={contextValue}>
      <FirebaseErrorListener />
      {children}
    </FirebaseContext.Provider>);
};
export const useFirebase = () => {
    const context = useContext(FirebaseContext);
    if (context === undefined) {
        throw new Error('useFirebase must be used within a FirebaseProvider.');
    }
    if (!context.areServicesAvailable || !context.firebaseApp || !context.firestore || !context.auth) {
        throw new Error('Firebase core services not available. Check FirebaseProvider props.');
    }
    return {
        firebaseApp: context.firebaseApp,
        firestore: context.firestore,
        auth: context.auth,
        user: context.user,
        isUserLoading: context.isUserLoading,
        userError: context.userError,
    };
};
export const useAuth = () => {
    const { auth } = useFirebase();
    return auth;
};
export const useFirestore = () => {
    const { firestore } = useFirebase();
    return firestore;
};
export const useFirebaseApp = () => {
    const { firebaseApp } = useFirebase();
    return firebaseApp;
};
export function useMemoFirebase(factory, deps) {
    const memoized = useMemo(factory, deps);
    if (typeof memoized !== 'object' || memoized === null)
        return memoized;
    memoized.__memo = true;
    return memoized;
}
export const useUser = () => {
    const { user, isUserLoading, userError } = useFirebase();
    return { user, isUserLoading, userError };
};
