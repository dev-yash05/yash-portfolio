import { Suspense } from "react";
import { getProjects } from "@/sanity/lib/queries";
import { ProjectsListClient } from "@/components/projects/ProjectsListClient";

async function ProjectsContent() {
  const projects = await getProjects();
  return <ProjectsListClient projects={projects} />;
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-6 py-12 space-y-6 animate-pulse">
          <div className="h-8 w-32 rounded bg-muted/70" />
          <div className="h-28 rounded-xl bg-muted/40" />
          <div className="h-28 rounded-xl bg-muted/40" />
        </div>
      }
    >
      <ProjectsContent />
    </Suspense>
  );
}
