import { useState } from 'react';
import { useApp } from '@/lib/app-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Clock, Trash2 } from 'lucide-react';

export default function WorkLogs() {
  const { workLogs, addWorkLog, deleteWorkLog, currentUser } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [hours, setHours] = useState('');
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const isAdmin = currentUser?.role === 'admin';

  const handleCreate = async () => {
    if (!hours || !desc.trim()) return;
    await addWorkLog({
      hours: parseFloat(hours),
      description: desc.trim(),
      date,
    });
    setHours('');
    setDesc('');
    setCreateOpen(false);
  };

  // Group by user
  const grouped = workLogs.reduce<Record<string, typeof workLogs>>((acc, log) => {
    (acc[log.user_name] ||= []).push(log);
    return acc;
  }, {});

  const userTotals = Object.entries(grouped).map(([name, logs]) => ({
    name,
    total: logs.reduce((s, l) => s + Number(l.hours), 0),
    logs: logs.sort((a, b) => b.date.localeCompare(a.date)),
  })).sort((a, b) => b.total - a.total);

  const displayLogs = isAdmin ? userTotals : userTotals.filter(u => u.name === currentUser?.name);

  const formatLogDate = (value: string) => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString();
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Work Logs
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAdmin ? 'All team logs' : 'Your logged hours'}
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Log Work</Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>Log Work</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Date</label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-muted border-border" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Hours</label>
                <Input type="number" step="0.5" min="0.5" max="24" placeholder="e.g. 4" value={hours} onChange={(e) => setHours(e.target.value)} className="bg-muted border-border" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Description</label>
                <Textarea placeholder="What did you work on?" value={desc} onChange={(e) => setDesc(e.target.value)} className="bg-muted border-border" rows={3} />
              </div>
              <Button onClick={handleCreate} disabled={!hours || !desc.trim()} className="w-full">Submit</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isAdmin && (
        <div className="bg-card border border-border rounded-lg p-4">
          <h2 className="text-sm font-medium text-foreground mb-3">Total Hours by User</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {userTotals.map(u => (
              <div key={u.name} className="bg-muted rounded p-3">
                <p className="text-xs text-muted-foreground">{u.name}</p>
                <p className="text-lg font-mono font-semibold text-foreground">{u.total}h</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-6">
        {displayLogs.map(({ name, total, logs }) => (
          <div key={name} className="bg-card border border-border rounded-lg">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="text-sm font-medium text-foreground">{name}</span>
              <span className="text-xs font-mono text-muted-foreground">{total}h total</span>
            </div>
            <div className="divide-y divide-border">
              {logs.map(log => (
                <div key={log.id} className="px-4 py-3 space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                      {formatLogDate(String(log.date))}
                    </span>
                    <span className="text-xs font-mono text-primary whitespace-nowrap">
                      {Number(log.hours)}h
                    </span>
                    {(isAdmin || log.user_id === currentUser?.id) && (
                      <button
                        onClick={() => deleteWorkLog(log.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors ml-auto shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-secondary-foreground break-words whitespace-pre-wrap">
                    {log.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
