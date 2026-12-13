import { initializeFirebase } from '@/firebase/init';
export async function callApi(path, values) {
  try {
    const { auth } = initializeFirebase();
    await auth.authStateReady();
    if (!auth.currentUser) return { error: 'Please sign in to continue.' };
    const token = await auth.currentUser.getIdToken();
    const response = await fetch(`/api${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(values), signal: AbortSignal.timeout(180000),
    });
    const data = await response.json();
    if (!response.ok) return { error: data.error || 'Request failed. Please try again.' };
    return data;
  } catch (error) {
    return { error: error.name === 'TimeoutError' ? 'The request timed out. Please try again.' : 'Unable to reach the server. Please try again.' };
  }
}
