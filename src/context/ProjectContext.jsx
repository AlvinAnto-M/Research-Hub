import { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { toast } from '@/hooks/use-toast';
export const ProjectContext = createContext(null);
export function ProjectProvider({ children }) {
  const { firestore, user } = useFirebase();
  const ref = useMemo(() => user?.emailVerified && !user.isAnonymous
    ? collection(firestore, 'userProfiles', user.uid, 'projects') : null,
    [firestore, user?.uid, user?.emailVerified, user?.isAnonymous]);
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    setProjects([]); setError(null); setIsLoading(true);
    if (!ref) { setIsLoading(false); return; }

    return onSnapshot(ref, snapshot => {
      setProjects(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
      setIsLoading(false);
    }, err => {
      console.error('Firestore project query failed', err.code, err.message);
      setError(err);
      setIsLoading(false);
    });
  }, [ref]);
  const save = useCallback(async operation => {
    try { if (!ref) return false; await operation(); return true; }
    catch { toast({ variant: 'destructive', title: 'Project could not be saved', description: 'Check your connection and account permissions, then try again.' }); return false; }
  }, [ref]);
  const addProject = useCallback(project => save(() => setDoc(doc(ref, project.id), project)), [save, ref]);
  const updateProject = useCallback(project => save(() => updateDoc(doc(ref, project.id), project)), [save, ref]);
  const removeProject = useCallback(id => save(() => deleteDoc(doc(ref, id))), [save, ref]);
  const getProjectById = useCallback(id => projects.find(project => project.id === id), [projects]);
  const value = useMemo(() => ({ canManage: !!ref, projects, isLoading, error, addProject, updateProject, removeProject, getProjectById }), [ref, projects, isLoading, error, addProject, updateProject, removeProject, getProjectById]);
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}
