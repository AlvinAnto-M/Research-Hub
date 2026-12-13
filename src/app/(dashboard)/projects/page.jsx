import { useContext } from 'react';
import { ProjectContext } from '@/context/ProjectContext';
import { ProjectList } from "@/components/projects/project-list";
import { ProjectStatusChart } from "@/components/projects/project-status-chart";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import Link from '@/lib/link';
export default function ProjectsPage() {
    const { error, canManage } = useContext(ProjectContext);
    if (!canManage) return <section className="space-y-3">
      <h1 className="text-3xl font-bold font-headline">My Projects</h1>
      <p>Sign in with Google or a verified email account to access projects. You can still use Paper Analyzer and Report Generator.</p>
    </section>;
    return (<div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold font-headline">My Projects</h1>
        <Button asChild>
          <Link href="/projects/new">
            <PlusCircle />
            New Project
          </Link>
        </Button>
      </div>
      
      {error ? (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-card p-5 space-y-3">
          <h2 className="font-semibold">Unable to load projects</h2>
          <p>{error.code === 'permission-denied'
            ? 'Firestore denied access to your projects. Ask the project administrator to check the database rules for your account.'
            : 'The project list is unavailable. Please try again.'}</p>
          <Button variant="outline" onClick={() => window.location.reload()}>Try again</Button>
        </div>
      ) : <><ProjectStatusChart /><ProjectList /></>}
    </div>);
}
