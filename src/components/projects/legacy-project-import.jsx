import { useState } from 'react';
import { doc, runTransaction } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { parseLegacyProjects, legacyProjectId } from '@/lib/legacy-projects';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
export function LegacyProjectImport() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState(() => {
    try { return parseLegacyProjects(localStorage.getItem('projects') || '[]').length > 0; }
    catch { return false; }
  });
  async function importProjects() {
    if (!user || busy) return;
    setBusy(true);
    try {
      const projects = parseLegacyProjects(localStorage.getItem('projects') || '[]');
      let count = 0;
      for (const project of projects) {
        const id = legacyProjectId(user.uid, project.id);
        const ref = doc(firestore, 'userProfiles', user.uid, 'projects', id);
        const created = await runTransaction(firestore, async transaction => {
          if ((await transaction.get(ref)).exists()) return false;
          transaction.set(ref, { ...project, id });
          return true;
        });
        if (created) count++;
      }
      setAvailable(false);
      toast({ title: 'Import complete', description: count + ' projects imported. Existing imports were left unchanged.' });
    } catch {
      toast({ variant: 'destructive', title: 'Import could not finish', description: 'Your local projects are unchanged. Check permissions and retry; completed imports will be skipped.' });
    } finally { setBusy(false); }
  }
  if (!available) return null;
  return <div className="rounded-md border p-4 mb-4 space-y-2"><p className="text-sm">Projects from the previous app were found in this browser. Import them into the currently signed-in account.</p><Button variant="outline" disabled={busy} onClick={importProjects}>{busy ? 'Importing…' : 'Import previous projects'}</Button></div>;
}
