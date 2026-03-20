import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, Task, ChatMessage, WorkLog } from './types';
import * as api from './api';

interface AppState {
  currentUser: User | null;
  users: User[];
  tasks: Task[];
  globalMessages: ChatMessage[];
  workLogs: WorkLog[];
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshTasks: () => Promise<void>;
  addTask: (data: { name: string; tags?: string[]; description?: string; assignee_id?: number; pin?: boolean }) => Promise<void>;
  updateTask: (id: number, data: { name?: string; status?: string; tags?: string[]; description?: string; assignee_id?: number | null; pin?: boolean }) => Promise<void>;
  deleteTask: (id: number) => Promise<void>;
  refreshGlobalChat: () => Promise<void>;
  sendGlobalMessage: (content: string) => Promise<void>;
  fetchTaskChat: (taskId: number) => Promise<ChatMessage[]>;
  sendTaskMessage: (taskId: number, content: string) => Promise<void>;
  refreshWorkLogs: () => Promise<void>;
  addWorkLog: (data: { hours: number; description: string; date: string }) => Promise<void>;
  deleteWorkLog: (id: number) => Promise<void>;
  refreshUsers: () => Promise<void>;
  updateUser: (id: number, data: { name?: string; email?: string; password?: string; role?: string }) => Promise<void>;
  deleteUser: (id: number) => Promise<void>;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [globalMessages, setGlobalMessages] = useState<ChatMessage[]>([]);
  const [workLogs, setWorkLogs] = useState<WorkLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Try to restore session on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.getMe()
        .then(user => setCurrentUser(user))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // Load data when user is authenticated
  useEffect(() => {
    if (currentUser) {
      Promise.all([
        api.fetchUsers().then(setUsers).catch(() => {}),
        api.fetchTasks().then(setTasks).catch(() => {}),
        api.fetchGlobalChat().then(setGlobalMessages).catch(() => {}),
        api.fetchWorkLogs().then(setWorkLogs).catch(() => {}),
      ]);
    }
  }, [currentUser]);

  const login = async (email: string, password: string) => {
    const { user, token } = await api.login(email, password);
    localStorage.setItem('token', token);
    setCurrentUser(user);
  };

  const register = async (name: string, email: string, password: string) => {
    const { user, token } = await api.register(name, email, password);
    localStorage.setItem('token', token);
    setCurrentUser(user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setCurrentUser(null);
    setUsers([]);
    setTasks([]);
    setGlobalMessages([]);
    setWorkLogs([]);
  };

  const refreshTasks = useCallback(async () => {
    const data = await api.fetchTasks();
    setTasks(data);
  }, []);

  const addTask = async (data: { name: string; tags?: string[]; description?: string; assignee_id?: number; pin?: boolean }) => {
    await api.createTask(data);
    await refreshTasks();
  };

  const updateTask = async (id: number, data: any) => {
    await api.updateTask(id, data);
    await refreshTasks();
  };

  const deleteTask = async (id: number) => {
    await api.deleteTask(id);
    await refreshTasks();
  };

  const refreshGlobalChat = useCallback(async () => {
    const data = await api.fetchGlobalChat();
    setGlobalMessages(data);
  }, []);

  const sendGlobalMessage = async (content: string) => {
    await api.sendGlobalMessage(content);
    await refreshGlobalChat();
  };

  const fetchTaskChat = async (taskId: number): Promise<ChatMessage[]> => {
    return api.fetchTaskChat(taskId);
  };

  const sendTaskMessage = async (taskId: number, content: string) => {
    await api.sendTaskMessage(taskId, content);
  };

  const refreshWorkLogs = useCallback(async () => {
    const data = await api.fetchWorkLogs();
    setWorkLogs(data);
  }, []);

  const addWorkLog = async (data: { hours: number; description: string; date: string }) => {
    await api.createWorkLog(data);
    await refreshWorkLogs();
  };

  const deleteWorkLog = async (id: number) => {
    await api.deleteWorkLog(id);
    await refreshWorkLogs();
  };

  const refreshUsers = useCallback(async () => {
    const data = await api.fetchUsers();
    setUsers(data);
  }, []);

  const updateUser = async (id: number, data: any) => {
    await api.updateUser(id, data);
    await refreshUsers();
  };

  const deleteUser = async (id: number) => {
    await api.deleteUser(id);
    await refreshUsers();
  };

  return (
    <AppContext.Provider value={{
      currentUser,
      users,
      tasks,
      globalMessages,
      workLogs,
      loading,
      login,
      register,
      logout,
      refreshTasks,
      addTask,
      updateTask,
      deleteTask,
      refreshGlobalChat,
      sendGlobalMessage,
      fetchTaskChat,
      sendTaskMessage,
      refreshWorkLogs,
      addWorkLog,
      deleteWorkLog,
      refreshUsers,
      updateUser,
      deleteUser,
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
