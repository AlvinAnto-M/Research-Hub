import { useMemo } from 'react';
import { FirebaseProvider } from '@/firebase/provider';
import { initializeFirebase } from '@/firebase/init';
export function FirebaseClientProvider({ children }) {
  const services = useMemo(() => initializeFirebase(), []);
  return <FirebaseProvider {...services}>{children}</FirebaseProvider>;
}