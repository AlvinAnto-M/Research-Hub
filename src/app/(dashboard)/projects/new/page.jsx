import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { ProjectContext } from '@/context/ProjectContext';
import { NewProjectForm } from '@/components/projects/new-project-form';
export default function NewProjectPage() {
    if (!useContext(ProjectContext).canManage) return <Navigate to="/projects" replace/>;
    return (<div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline">Create New Project</h1>
        <p className="text-muted-foreground">
          Fill in the details below to start a new research project.
        </p>
      </div>
      <NewProjectForm />
    </div>);
}
