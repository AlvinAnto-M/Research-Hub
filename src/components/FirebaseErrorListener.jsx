import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { toast } from '@/hooks/use-toast';
export function FirebaseErrorListener() {
  useEffect(() => {
    const handler = () => toast({ variant: 'destructive', title: 'Database request failed', description: 'Check your connection and account permissions, then try again.' });
    errorEmitter.on('permission-error', handler);
    return () => errorEmitter.off('permission-error', handler);
  }, []);
  return null;
}