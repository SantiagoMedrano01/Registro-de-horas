import TimeTracker from '@/components/TimeTracker';
import { getTodayRecords, getUniqueProjects } from '@/app/actions';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [recordsResult, projectsResult] = await Promise.all([
    getTodayRecords(),
    getUniqueProjects()
  ]);

  const todayLogs = recordsResult.data || [];
  const availableProjects = projectsResult.data || [];

  return (
    <TimeTracker
      initialLogs={todayLogs}
      availableProjects={availableProjects}
    />
  );
}
