import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Outlet, Navigate, Link } from 'react-router-dom';
import { FirebaseClientProvider, useFirebase } from '@/firebase';
import { Toaster } from '@/components/ui/toaster';
import LoginPage from '@/app/page';
import DashboardLayout from '@/app/(dashboard)/layout';
import ProjectsPage from '@/app/(dashboard)/projects/page';
import NewProjectPage from '@/app/(dashboard)/projects/new/page';
import ProjectPage from '@/app/(dashboard)/projects/[id]/page';
import EditProjectPage from '@/app/(dashboard)/projects/[id]/edit/page';
import ResearchPage from '@/app/(dashboard)/research-ahead/page';
import BookmarksPage from '@/app/(dashboard)/bookmarks/page';
import ReportPage from '@/app/(dashboard)/report-generator/page';
import '@/app/globals.css';

class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error(error); }
  render() { return this.state.failed ? <main className="p-8"><h1>Unable to load Research Hub</h1><p>Check your configuration and reload to try again.</p><button onClick={() => window.location.reload()}>Reload</button></main> : this.props.children; }
}
function ProtectedLayout() {
  const { user, isUserLoading, userError } = useFirebase();
  if (isUserLoading) return <p className="p-8" role="status">Loading your session…</p>;
  if (userError) return <p role="alert">Unable to load your session. Please reload.</p>;
  return user ? <DashboardLayout><Outlet/></DashboardLayout> : <Navigate to="/" replace/>;
}
createRoot(document.getElementById('root')).render(
  <React.StrictMode><ErrorBoundary><BrowserRouter><FirebaseClientProvider>
    <Routes>
      <Route path="/" element={<LoginPage/>}/>
      <Route element={<ProtectedLayout/>}>
        <Route path="/projects" element={<ProjectsPage/>}/>
        <Route path="/projects/new" element={<NewProjectPage/>}/>
        <Route path="/projects/:id" element={<ProjectPage/>}/>
        <Route path="/projects/:id/edit" element={<EditProjectPage/>}/>
        <Route path="/research-ahead" element={<ResearchPage/>}/>
        <Route path="/bookmarks" element={<BookmarksPage/>}/>
        <Route path="/report-generator" element={<ReportPage/>}/>
      </Route>
      <Route path="*" element={<main className="p-8"><h1>Page not found</h1><Link to="/projects">Return to projects</Link></main>}/>
    </Routes><Toaster/>
  </FirebaseClientProvider></BrowserRouter></ErrorBoundary></React.StrictMode>
);
