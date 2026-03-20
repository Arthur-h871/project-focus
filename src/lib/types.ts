export type UserRole = 'admin' | 'user';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  created_at?: string;
}

export type TaskStatus = 'unassigned' | 'in_progress' | 'completed';

export type TaskTag = 'backend' | 'frontend' | 'design' | 'documentation' | 'devops' | 'bug';

export interface Task {
  id: number;
  name: string;
  status: TaskStatus;
  pin?: boolean;
  tags: TaskTag[];
  assignee_id?: number | null;
  assignee_name?: string;
  created_at: string;
  description?: string;
}

export interface ChatMessage {
  id: number;
  user_id: number;
  user_name: string;
  content: string;
  timestamp: string;
  task_id?: number | null;
}

export interface WorkLog {
  id: number;
  user_id: number;
  user_name: string;
  hours: number;
  description: string;
  date: string;
}

export const TAG_COLORS: Record<TaskTag, string> = {
  backend: 'bg-info/20 text-info',
  frontend: 'bg-primary/20 text-primary',
  design: 'bg-warning/20 text-warning',
  documentation: 'bg-muted text-muted-foreground',
  devops: 'bg-success/20 text-success',
  bug: 'bg-destructive/20 text-destructive',
};

export const STATUS_STYLES: Record<TaskStatus, { label: string; class: string }> = {
  unassigned: { label: 'Unassigned', class: 'bg-muted text-muted-foreground' },
  in_progress: { label: 'In Progress', class: 'bg-warning/20 text-warning' },
  completed: { label: 'Completed', class: 'bg-success/20 text-success' },
};
