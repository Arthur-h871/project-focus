const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

function getToken(): string | null {
  return localStorage.getItem('token');
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...authHeaders(), ...options?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

// Auth
export async function login(email: string, password: string) {
  return request<{ user: any; token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function register(name: string, email: string, password: string) {
  return request<{ user: any; token: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export async function getMe() {
  return request<any>('/api/auth/me');
}

// Users
export async function fetchUsers() {
  return request<any[]>('/api/users');
}

export async function updateUser(id: number, data: { name?: string; email?: string; password?: string; role?: string }) {
  return request<any>(`/api/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(id: number) {
  return request<any>(`/api/users/${id}`, { method: 'DELETE' });
}

// Tasks
export async function fetchTasks() {
  return request<any[]>('/api/tasks');
}

export async function createTask(data: { name: string; tags?: string[]; description?: string; assignee_id?: number; pin?: boolean }) {
  return request<any>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTask(id: number, data: { name?: string; status?: string; tags?: string[]; description?: string; assignee_id?: number | null; pin?: boolean }) {
  return request<any>(`/api/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTask(id: number) {
  return request<any>(`/api/tasks/${id}`, { method: 'DELETE' });
}

// Global Chat
export async function fetchGlobalChat() {
  return request<any[]>('/api/chat');
}

export async function sendGlobalMessage(content: string) {
  return request<any>('/api/chat', {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

// Task Chat
export async function fetchTaskChat(taskId: number) {
  return request<any[]>(`/api/chat/task/${taskId}`);
}

export async function sendTaskMessage(taskId: number, content: string) {
  return request<any>(`/api/chat/task/${taskId}`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

// Work Logs
export async function fetchWorkLogs() {
  return request<any[]>('/api/worklogs');
}

export async function createWorkLog(data: { hours: number; description: string; date: string }) {
  return request<any>('/api/worklogs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateWorkLog(id: number, data: { hours?: number; description?: string; date?: string }) {
  return request<any>(`/api/worklogs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteWorkLog(id: number) {
  return request<any>(`/api/worklogs/${id}`, { method: 'DELETE' });
}
