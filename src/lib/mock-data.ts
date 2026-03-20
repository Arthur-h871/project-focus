import { User, Task, ChatMessage, WorkLog } from './types';

export const currentUser: User = {
  id: 'u1',
  name: 'Admin User',
  role: 'admin',
};

export const users: User[] = [
  currentUser,
  { id: 'u2', name: 'Alice Chen', role: 'user' },
  { id: 'u3', name: 'Bob Martinez', role: 'user' },
  { id: 'u4', name: 'Carol Lee', role: 'user' },
];

export const tasks: Task[] = [
  { id: 't1', name: 'Set up CI/CD pipeline', status: 'completed', tags: ['devops'], assignee: 'u2', createdAt: '2026-03-15', description: 'Configure GitHub Actions for automated builds and deployments.' },
  { id: 't2', name: 'Design dashboard layout', status: 'in_progress', tags: ['design', 'frontend'], assignee: 'u3', createdAt: '2026-03-16', description: 'Create wireframes and implement the main dashboard view.' },
  { id: 't3', name: 'API authentication module', status: 'in_progress', tags: ['backend'], assignee: 'u2', createdAt: '2026-03-17', description: 'Implement JWT-based auth for the REST API.' },
  { id: 't4', name: 'Write API documentation', status: 'unassigned', tags: ['documentation'], createdAt: '2026-03-18', description: 'Document all API endpoints with examples.' },
  { id: 't5', name: 'Fix login redirect bug', status: 'unassigned', tags: ['bug', 'frontend'], createdAt: '2026-03-19', description: 'Users are not redirected after login on mobile.' },
  { id: 't6', name: 'Database migration script', status: 'completed', tags: ['backend', 'devops'], assignee: 'u4', createdAt: '2026-03-14', description: 'Create migration scripts for schema v2.' },
];

export const globalMessages: ChatMessage[] = [
  { id: 'm1', userId: 'u2', userName: 'Alice Chen', content: 'Hey team, the CI pipeline is now live!', timestamp: '2026-03-18T09:00:00' },
  { id: 'm2', userId: 'u3', userName: 'Bob Martinez', content: 'Nice work Alice! Dashboard wireframes are almost done.', timestamp: '2026-03-18T09:15:00' },
  { id: 'm3', userId: 'u1', userName: 'Admin User', content: 'Great progress everyone. Let\'s sync tomorrow at 10am.', timestamp: '2026-03-18T10:00:00' },
  { id: 'm4', userId: 'u4', userName: 'Carol Lee', content: 'Migration scripts are ready for review.', timestamp: '2026-03-18T11:30:00' },
];

export const taskMessages: Record<string, ChatMessage[]> = {
  t2: [
    { id: 'tm1', userId: 'u3', userName: 'Bob Martinez', content: 'Starting the dashboard wireframes now.', timestamp: '2026-03-16T14:00:00' },
    { id: 'tm2', userId: 'u1', userName: 'Admin User', content: 'Make sure to include the work log summary widget.', timestamp: '2026-03-16T14:30:00' },
  ],
  t3: [
    { id: 'tm3', userId: 'u2', userName: 'Alice Chen', content: 'Using JWT with refresh tokens. Any objections?', timestamp: '2026-03-17T10:00:00' },
    { id: 'tm4', userId: 'u1', userName: 'Admin User', content: 'Sounds good. Make sure token expiry is configurable.', timestamp: '2026-03-17T10:15:00' },
  ],
};

export const workLogs: WorkLog[] = [
  { id: 'w1', userId: 'u2', userName: 'Alice Chen', hours: 6, description: 'CI/CD pipeline setup and testing', date: '2026-03-15' },
  { id: 'w2', userId: 'u2', userName: 'Alice Chen', hours: 4, description: 'Auth module research and planning', date: '2026-03-17' },
  { id: 'w3', userId: 'u3', userName: 'Bob Martinez', hours: 5, description: 'Dashboard wireframes and component design', date: '2026-03-16' },
  { id: 'w4', userId: 'u3', userName: 'Bob Martinez', hours: 7, description: 'Dashboard implementation - layout and grid', date: '2026-03-18' },
  { id: 'w5', userId: 'u4', userName: 'Carol Lee', hours: 8, description: 'Database migration scripts v2', date: '2026-03-14' },
  { id: 'w6', userId: 'u4', userName: 'Carol Lee', hours: 3, description: 'Migration testing and edge cases', date: '2026-03-15' },
  { id: 'w7', userId: 'u1', userName: 'Admin User', hours: 2, description: 'Sprint planning and task creation', date: '2026-03-18' },
];
