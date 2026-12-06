import { JobsWorkspaceClient } from "@/components/jobs/JobsWorkspaceClient";
import { getActiveSession } from "@/lib/auth/session";
import { demoStore } from "@/lib/demo/store";

export default async function JobsPage() {
  const [jobs, session] = await Promise.all([demoStore.getJobs(), getActiveSession()]);
  return (
    <JobsWorkspaceClient
      initialJobs={jobs}
      activeWorkerId={session?.workerId}
    />
  );
}
