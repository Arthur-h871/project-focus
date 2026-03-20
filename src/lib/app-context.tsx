import { createContext, useContext, useState, ReactNode } from 'react';
import { User, Task, ChatMessage, WorkLog } from './types';
import { currentUser as defaultUser, tasks as defaultTasks, globalMessages as defaultGlobal, taskMessages as defaultTaskMsgs, workLogs as defaultLogs, users as defaultUsers } from './mock-data';

interface AppState {
  currentUser: User;
  users: User[];
  tasks: Task[];
  globalMessages: ChatMessage[];
  taskMessages: Record<string, ChatMessage[]>;
  workLogs: WorkLog[];
  addTask: (task: Task) => void;
  updateTaskStatus: (id: string, status: Task['status']) => void;
  addGlobalMessage: (msg: ChatMessage) => void;
  addTaskMessage: (taskId: string, msg: ChatMessage) => void;
  addWorkLog: (log: WorkLog) => void;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(defaultTasks);
  const [globalMessages, setGlobalMessages] = useState<ChatMessage[]>(defaultGlobal);
  const [taskMsgs, setTaskMsgs] = useState<Record<string, ChatMessage[]>>(defaultTaskMsgs);
  const [workLogs, setWorkLogs] = useState<WorkLog[]>(defaultLogs);

  const addTask = (task: Task) => setTasks(prev => [task, ...prev]);
  const updateTaskStatus = (id: string, status: Task['status']) =>
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t));
  const addGlobalMessage = (msg: ChatMessage) => setGlobalMessages(prev => [...prev, msg]);
  const addTaskMessage = (taskId: string, msg: ChatMessage) =>
    setTaskMsgs(prev => ({ ...prev, [taskId]: [...(prev[taskId] || []), msg] }));
  const addWorkLog = (log: WorkLog) => setWorkLogs(prev => [log, ...prev]);

  return (
    <AppContext.Provider value={{
      currentUser: defaultUser,
      users: defaultUsers,
      tasks,
      globalMessages,
      taskMessages: taskMsgs,
      workLogs,
      addTask,
      updateTaskStatus,
      addGlobalMessage,
      addTaskMessage,
      addWorkLog,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
