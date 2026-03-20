import { useApp } from '@/lib/app-context';
import { STATUS_STYLES } from '@/lib/types';
import { CheckSquare, Clock, Users, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const { tasks, workLogs, users } = useApp();

  const totalTasks = tasks.length;
  const completed = tasks.filter(t => t.status === 'completed').length;
  const inProgress = tasks.filter(t => t.status === 'in_progress').length;
  const totalHours = workLogs.reduce((s, l) => s + l.hours, 0);

  const stats = [
    { label: 'Total Tasks', value: totalTasks, icon: CheckSquare },
    { label: 'In Progress', value: inProgress, icon: TrendingUp },
    { label: 'Completed', value: completed, icon: CheckSquare },
    { label: 'Hours Logged', value: totalHours, icon: Clock },
  ];

  const userHours = users
    .filter(u => u.role === 'user')
    .map(u => ({
      ...u,
      hours: workLogs.filter(l => l.userId === u.id).reduce((s, l) => s + l.hours, 0),
    }))
    .sort((a, b) => b.hours - a.hours);

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Project overview and metrics</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-card border border-border p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground uppercase tracking-wide">{s.label}</span>
              <s.icon className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-semibold font-mono text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-lg p-4">
          <h2 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-primary" />
            Recent Tasks
          </h2>
          <div className="space-y-2">
            {tasks.slice(0, 5).map(t => (
              <div key={t.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <span className="text-sm text-foreground">{t.name}</span>
                <span className={`text-xs px-2 py-0.5 rounded ${STATUS_STYLES[t.status].class}`}>
                  {STATUS_STYLES[t.status].label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <h2 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Team Hours
          </h2>
          <div className="space-y-3">
            {userHours.map(u => (
              <div key={u.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <span className="text-sm text-foreground">{u.name}</span>
                <span className="text-sm font-mono text-muted-foreground">{u.hours}h</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
