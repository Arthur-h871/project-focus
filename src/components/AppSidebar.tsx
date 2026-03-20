import { LayoutDashboard, CheckSquare, MessageSquare, Clock, LogOut } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useApp } from '@/lib/app-context';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

const navItems = [
  { title: 'Dashboard', url: '/', icon: LayoutDashboard },
  { title: 'Tasks', url: '/tasks', icon: CheckSquare },
  { title: 'Global Chat', url: '/chat', icon: MessageSquare },
  { title: 'Work Logs', url: '/logs', icon: Clock },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const { currentUser, logout } = useApp();
  const collapsed = state === 'collapsed';

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <div className="px-4 py-5 flex items-center gap-2 border-b border-border">
          <img src="/WhatsApp Image 2026-03-20 at 00.37.08.jpeg" alt="ptatya" className="w-7 h-7 rounded object-cover flex-shrink-0" />
          {!collapsed && <span className="font-semibold text-foreground text-[20.4px] tracking-tight">PTAYA</span>}
        </div>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === '/'}
                      className="flex items-center gap-3 px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                      activeClassName="bg-sidebar-accent text-primary font-medium"
                    >
                      <item.icon className="h-4 w-4 flex-shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {!collapsed && (
          <div className="mt-auto px-4 py-4 border-t border-border">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center">
                <span className="text-primary text-xs font-mono font-bold">{currentUser?.name?.charAt(0).toUpperCase() || '?'}</span>
              </div>
              <div className="text-xs flex-1">
                <p className="text-foreground font-medium">{currentUser?.name}</p>
                <p className="text-muted-foreground">{currentUser?.role}</p>
              </div>
              <button onClick={logout} className="text-muted-foreground hover:text-foreground transition-colors" title="Sair">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
