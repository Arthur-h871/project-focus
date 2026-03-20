import { useState, useEffect } from 'react';
import { useApp } from '@/lib/app-context';
import { Task, TaskStatus, TaskTag, STATUS_STYLES, TAG_COLORS, ChatMessage } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { ChatPanel } from '@/components/ChatPanel';
import { Plus, ArrowLeft, MessageSquare, UserPlus, Pin } from 'lucide-react';

const allTags: TaskTag[] = ['backend', 'frontend', 'design', 'documentation', 'devops', 'bug'];

export default function Tasks() {
  const { tasks, users, currentUser, addTask, updateTask, fetchTaskChat, sendTaskMessage } = useApp();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>('none');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTags, setNewTags] = useState<TaskTag[]>([]);
  const [newPin, setNewPin] = useState(false);
  const [taskChatMsgs, setTaskChatMsgs] = useState<ChatMessage[]>([]);

  const isAdmin = currentUser?.role === 'admin';

  const filtered = filterStatus === 'all' ? tasks : tasks.filter(t => t.status === filterStatus);
  const orderedTasks = [...filtered].sort((a, b) => {
    if (Boolean(a.pin) !== Boolean(b.pin)) return a.pin ? -1 : 1;
    const aPriority = a.assignee_id === currentUser?.id ? 0 : !a.assignee_id ? 1 : 2;
    const bPriority = b.assignee_id === currentUser?.id ? 0 : !b.assignee_id ? 1 : 2;
    if (aPriority !== bPriority) return aPriority - bPriority;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  // Load task chat when a task is selected
  useEffect(() => {
    if (selectedTask) {
      fetchTaskChat(selectedTask.id).then(setTaskChatMsgs).catch(() => setTaskChatMsgs([]));
    }
  }, [selectedTask, fetchTaskChat]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await addTask({
      name: newName.trim(),
      tags: newTags,
      description: newDesc.trim() || undefined,
      pin: newPin,
    });
    setNewName('');
    setNewDesc('');
    setNewTags([]);
    setNewPin(false);
    setCreateOpen(false);
  };

  const toggleTag = (tag: TaskTag) => {
    setNewTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const handleAssignSelf = async (task: Task) => {
    await updateTask(task.id, { assignee_id: currentUser!.id, status: 'in_progress' });
  };

  const handleUnassign = async (task: Task) => {
    await updateTask(task.id, { assignee_id: null, status: 'unassigned' });
  };

  const handleAssignUser = async (task: Task) => {
    const assigneeId = selectedAssigneeId === 'none' ? null : Number(selectedAssigneeId);
    await updateTask(task.id, {
      assignee_id: assigneeId,
      status: assigneeId ? 'in_progress' : 'unassigned',
    });
    setAssignOpen(false);
  };

  if (selectedTask) {
    const task = tasks.find(t => t.id === selectedTask.id) || selectedTask;
    return (
      <div className="flex flex-col h-[calc(100vh-7rem)] max-w-5xl">
        <button onClick={() => setSelectedTask(null)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to tasks
        </button>
        <div className="bg-card border border-border rounded-lg p-4 mb-4">
          <div className="flex items-start justify-between mb-3">
            <h2 className="text-lg font-semibold text-foreground">{task.name}</h2>
            <div className="flex items-center gap-2">
              {/* Users can assign themselves or unassign */}
              {!isAdmin && !task.assignee_id && (
                <Button size="sm" variant="outline" onClick={() => handleAssignSelf(task)}>
                  <UserPlus className="h-4 w-4 mr-1" /> Atribuir a mim
                </Button>
              )}
              {!isAdmin && task.assignee_id === currentUser?.id && (
                <Button size="sm" variant="outline" onClick={() => handleUnassign(task)}>
                  Desatribuir
                </Button>
              )}
              {/* Status change - admin or assigned user */}
              {(isAdmin || task.assignee_id === currentUser?.id) && (
                <Select value={task.status} onValueChange={(v) => updateTask(task.id, { status: v as TaskStatus })}>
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
              {isAdmin && (
                <Dialog
                  open={assignOpen}
                  onOpenChange={(open) => {
                    setAssignOpen(open);
                    if (open) {
                      setSelectedAssigneeId(task.assignee_id ? String(task.assignee_id) : 'none');
                    }
                  }}
                >
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline">Designar</Button>
                  </DialogTrigger>
                  <DialogContent className="bg-card border-border">
                    <DialogHeader>
                      <DialogTitle>Designar tarefa</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <Select value={selectedAssigneeId} onValueChange={setSelectedAssigneeId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha um usuário" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sem designação</SelectItem>
                          {users.map((user) => (
                            <SelectItem key={user.id} value={String(user.id)}>
                              {user.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button className="w-full" onClick={() => handleAssignUser(task)}>
                        Salvar designação
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
              {isAdmin && (
                <Button
                  size="sm"
                  variant={task.pin ? 'default' : 'outline'}
                  onClick={() => updateTask(task.id, { pin: !task.pin })}
                >
                  <Pin className="h-4 w-4 mr-1" /> {task.pin ? 'Prioritária' : 'Marcar prioridade'}
                </Button>
              )}
            </div>
          </div>
          {task.description && <p className="text-sm text-secondary-foreground mb-3">{task.description}</p>}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded ${STATUS_STYLES[task.status].class}`}>
              {STATUS_STYLES[task.status].label}
            </span>
            {task.tags.map(tag => (
              <span key={tag} className={`text-xs px-2 py-0.5 rounded ${TAG_COLORS[tag]}`}>{tag}</span>
            ))}
            {task.pin && (
              <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary">Prioritária</span>
            )}
            {task.assignee_name && (
              <span className="text-xs text-muted-foreground">Atribuída a: {task.assignee_name}</span>
            )}
            <span className="text-xs text-muted-foreground ml-auto">Criada em {new Date(task.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        <div className="flex-1 bg-card border border-border rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-2 border-b border-border flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Task Chat</span>
          </div>
          <ChatPanel
            messages={taskChatMsgs}
            onSend={async (content) => {
              await sendTaskMessage(task.id, content);
              const updated = await fetchTaskChat(task.id);
              setTaskChatMsgs(updated);
            }}
            placeholder="Discutir esta tarefa..."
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
                  <button
                    type="button"
                    onClick={() => setNewPin(prev => !prev)}
                    className={`w-full flex items-center justify-center gap-2 text-sm px-3 py-2 rounded border transition-colors ${
                      newPin ? 'bg-primary/20 text-primary border-transparent' : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Pin className="h-4 w-4" /> {newPin ? 'Prioritária' : 'Marcar como prioritária'}
                  </button>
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
        {orderedTasks.map(task => (
          <div key={task.id} className="w-full flex items-center gap-2">
            {isAdmin && (
              <Button
                size="icon"
                variant={task.pin ? 'default' : 'outline'}
                onClick={() => updateTask(task.id, { pin: !task.pin })}
                className="h-9 w-9"
                title={task.pin ? 'Remover prioridade' : 'Marcar prioridade'}
              >
                <Pin className="h-4 w-4" />
              </Button>
            )}
            <button
              onClick={() => setSelectedTask(task)}
              className="flex-1 flex items-center gap-4 px-4 py-3 bg-card border border-border rounded-lg hover:border-primary/30 transition-colors text-left"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{task.name}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {task.tags.map(tag => (
                    <span key={tag} className={`text-xs px-1.5 py-0.5 rounded ${TAG_COLORS[tag]}`}>{tag}</span>
                  ))}
                  {task.pin && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-primary/20 text-primary">Prioritária</span>
                  )}
                </div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded whitespace-nowrap ${STATUS_STYLES[task.status].class}`}>
                {STATUS_STYLES[task.status].label}
              </span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
