import { useState, useEffect } from 'react';
import { onSnapshot, } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
/**
 * React hook to subscribe to a single Firestore document in real-time.
 * Handles nullable references.
 *
 * IMPORTANT! YOU MUST MEMOIZE the inputted memoizedTargetRefOrQuery or BAD THINGS WILL HAPPEN
 * use useMemo to memoize it per React guidence.  Also make sure that it's dependencies are stable
 * references
 *
 *
 * @template T Optional type for document data. Defaults to any.
 * @param {DocumentReference<DocumentData> | null | undefined} docRef -
 * The Firestore DocumentReference. Waits if null/undefined.
 * @returns {UseDocResult<T>} Object with data, isLoading, error.
 */
export function useDoc(memoizedDocRef) {
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!memoizedDocRef) {
            setData(null);
            setIsLoading(false);
            setError(null);
            return;
        }
        setIsLoading(true);
        setError(null);
        // Optional: setData(null); // Clear previous data instantly
        const unsubscribe = onSnapshot(memoizedDocRef, (snapshot) => {
            if (snapshot.exists()) {
                setData({ ...snapshot.data(), id: snapshot.id });
            }
            else {
                // Document does not exist
                setData(null);
            }
            setError(null); // Clear any previous error on successful snapshot (even if doc doesn't exist)
            setIsLoading(false);
        }, (error) => {
            const contextualError = new FirestorePermissionError({
                operation: 'get',
                path: memoizedDocRef.path,
            });
            setError(contextualError);
            setData(null);
            setIsLoading(false);
            // trigger global error propagation
            errorEmitter.emit('permission-error', contextualError);
        });
        return () => unsubscribe();
    }, [memoizedDocRef]); // Re-run if the memoizedDocRef changes.
    return { data, isLoading, error };
}
