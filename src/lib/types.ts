export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar?: string;
}

export type TaskStatus = 'unassigned' | 'in_progress' | 'completed';

export type TaskTag = 'backend' | 'frontend' | 'design' | 'documentation' | 'devops' | 'bug';

export interface Task {
  id: string;
  name: string;
  status: TaskStatus;
  tags: TaskTag[];
  assignee?: string;
  createdAt: string;
  description?: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: string;
}

export interface WorkLog {
  id: string;
  userId: string;
  userName: string;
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
