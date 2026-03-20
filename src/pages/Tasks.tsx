import { useState } from 'react';
import { useApp } from '@/lib/app-context';
import { Task, TaskStatus, TaskTag, STATUS_STYLES, TAG_COLORS } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { ChatPanel } from '@/components/ChatPanel';
import { Plus, ArrowLeft, MessageSquare } from 'lucide-react';

const allTags: TaskTag[] = ['backend', 'frontend', 'design', 'documentation', 'devops', 'bug'];

export default function Tasks() {
  const { tasks, currentUser, addTask, updateTaskStatus, taskMessages, addTaskMessage } = useApp();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTags, setNewTags] = useState<TaskTag[]>([]);

  const isAdmin = currentUser.role === 'admin';

  const filtered = filterStatus === 'all' ? tasks : tasks.filter(t => t.status === filterStatus);

  const handleCreate = () => {
    if (!newName.trim()) return;
    const task: Task = {
      id: `t${Date.now()}`,
      name: newName.trim(),
      status: 'unassigned',
      tags: newTags,
      createdAt: new Date().toISOString().split('T')[0],
      description: newDesc.trim() || undefined,
    };
    addTask(task);
    setNewName('');
    setNewDesc('');
    setNewTags([]);
    setCreateOpen(false);
  };

  const toggleTag = (tag: TaskTag) => {
    setNewTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  if (selectedTask) {
    const task = tasks.find(t => t.id === selectedTask.id) || selectedTask;
    const msgs = taskMessages[task.id] || [];
    return (
      <div className="flex flex-col h-[calc(100vh-7rem)] max-w-5xl">
        <button onClick={() => setSelectedTask(null)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to tasks
        </button>
        <div className="bg-card border border-border rounded-lg p-4 mb-4">
          <div className="flex items-start justify-between mb-3">
            <h2 className="text-lg font-semibold text-foreground">{task.name}</h2>
            {isAdmin && (
              <Select value={task.status} onValueChange={(v) => updateTaskStatus(task.id, v as TaskStatus)}>
                <SelectTrigger className="w-36 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
          {task.description && <p className="text-sm text-secondary-foreground mb-3">{task.description}</p>}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded ${STATUS_STYLES[task.status].class}`}>
              {STATUS_STYLES[task.status].label}
            </span>
            {task.tags.map(tag => (
              <span key={tag} className={`text-xs px-2 py-0.5 rounded ${TAG_COLORS[tag]}`}>{tag}</span>
            ))}
            <span className="text-xs text-muted-foreground ml-auto">Created {task.createdAt}</span>
          </div>
        </div>
        <div className="flex-1 bg-card border border-border rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-2 border-b border-border flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Task Chat</span>
          </div>
          <ChatPanel
            messages={msgs}
            onSend={(content) => addTaskMessage(task.id, {
              id: `tm${Date.now()}`,
              userId: currentUser.id,
              userName: currentUser.name,
              content,
              timestamp: new Date().toISOString(),
            })}
            placeholder="Discuss this task..."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Tasks</h1>
          <p className="text-sm text-muted-foreground mt-1">{tasks.length} total tasks</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-36 h-9 text-sm">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="unassigned">Unassigned</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          {isAdmin && (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> New Task</Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border">
                <DialogHeader>
                  <DialogTitle>Create Task</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input placeholder="Task name" value={newName} onChange={(e) => setNewName(e.target.value)} className="bg-muted border-border" />
                  <Textarea placeholder="Description (optional)" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="bg-muted border-border" rows={3} />
                  <div>
                    <label className="text-xs text-muted-foreground mb-2 block">Tags</label>
                    <div className="flex flex-wrap gap-2">
                      {allTags.map(tag => (
                        <button
                          key={tag}
                          onClick={() => toggleTag(tag)}
                          className={`text-xs px-2 py-1 rounded border transition-colors ${
                            newTags.includes(tag) ? TAG_COLORS[tag] + ' border-transparent' : 'border-border text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Button onClick={handleCreate} disabled={!newName.trim()} className="w-full">Create</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <div className="space-y-1">
        {filtered.map(task => (
          <button
            key={task.id}
            onClick={() => setSelectedTask(task)}
            className="w-full flex items-center gap-4 px-4 py-3 bg-card border border-border rounded-lg hover:border-primary/30 transition-colors text-left"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{task.name}</p>
              <div className="flex items-center gap-2 mt-1">
                {task.tags.map(tag => (
                  <span key={tag} className={`text-xs px-1.5 py-0.5 rounded ${TAG_COLORS[tag]}`}>{tag}</span>
                ))}
              </div>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded whitespace-nowrap ${STATUS_STYLES[task.status].class}`}>
              {STATUS_STYLES[task.status].label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
