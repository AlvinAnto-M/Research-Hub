/**
 * Barrel file for Firebase services and hooks.
 * Centralizes all Firebase-related exports.
 */
export * from './init';
export { FirebaseProvider, useFirebase, useAuth, useFirestore, useFirebaseApp, useMemoFirebase, useUser } from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';

export * from './errors';
export * from './error-emitter';
