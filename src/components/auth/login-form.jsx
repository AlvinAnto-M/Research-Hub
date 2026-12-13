import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, signInAnonymously } from 'firebase/auth';
import { useFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' });
const messages = {
  'auth/popup-blocked': 'Allow pop-ups for this site, then try Google sign-in again.',
  'auth/unauthorized-domain': 'This domain needs to be authorized in Firebase Authentication.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled. Please contact your administrator.',
  'auth/network-request-failed': 'Unable to connect. Check your connection and try again.',
  'auth/account-exists-with-different-credential': 'Please sign in using the original method for this email address.',
};
export function LoginForm() {
  const { auth, user, isUserLoading } = useFirebase();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  async function login(event, method = 'email') {
    event.preventDefault();
    if (busy) return;
    setBusy(method);
    setError('');
    try {
      if (method === 'google') await signInWithPopup(auth, google);
      else if (method === 'guest') await signInAnonymously(auth);
      else {
        const fields = new FormData(event.currentTarget);
        await signInWithEmailAndPassword(auth, fields.get('email').trim(), fields.get('password'));
      }
      navigate('/projects', { replace: true });
    } catch (err) {
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(err.code)) return;
      setError(messages[err.code] || (method === 'google' ? 'Google sign-in failed. Please try again.' : 'Sign-in failed. Check your credentials and try again.'));
    } finally { setBusy(null); }
  }
  if (isUserLoading) return <p role="status">Loading your session…</p>;
  if (user) return <Navigate to="/projects" replace/>;
  return <Card><CardHeader><CardTitle className="font-headline text-2xl">Login</CardTitle><CardDescription>Enter your credentials to access your dashboard.</CardDescription></CardHeader>
    <CardContent><form onSubmit={login} className="space-y-4">
      <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" autoComplete="username" required placeholder="faculty@university.edu"/></div>
      <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" name="password" type="password" autoComplete="current-password" required/></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={!!busy} className="w-full">{busy === 'email' ? 'Signing in…' : 'Sign In'}</Button>
      <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="flex-1 border-t"/>or<span className="flex-1 border-t"/></div>
      <Button type="button" variant="outline" disabled={!!busy} className="w-full bg-white text-gray-800 hover:bg-gray-50 hover:text-gray-900" onClick={event => login(event, 'google')}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" className="mr-2">
          <path fill="#4285F4" d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.909c1.702-1.567 2.683-3.875 2.683-6.614Z"/>
          <path fill="#34A853" d="M9 18c2.43 0 4.468-.806 5.957-2.181l-2.909-2.258c-.806.54-1.837.859-3.048.859-2.344 0-4.328-1.583-5.036-3.71H.957v2.332A9 9 0 0 0 9 18Z"/>
          <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A9 9 0 0 0 0 9c0 1.452.348 2.827.957 4.042Z"/>
          <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.441 1.346l2.581-2.581C13.464.892 11.426 0 9 0A9 9 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"/>
        </svg>
        {busy === 'google' ? 'Waiting for Google…' : 'Continue with Google'}
      </Button>
      <Button type="button" variant="ghost" disabled={!!busy} className="w-full" onClick={event => login(event, 'guest')}>{busy === 'guest' ? 'Signing in…' : 'Continue as guest'}</Button>
      <p className="text-xs text-muted-foreground">Sign in with an account to access your work across devices. Guest data stays tied to this browser session.</p>
    </form></CardContent></Card>;
}
