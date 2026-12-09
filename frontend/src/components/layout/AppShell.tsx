import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  BrainCircuit,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  FileClock,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { ROLE_LABELS, UserRole } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  roles: UserRole[];
  section?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Executive Overview',
    to: '/app/overview',
    icon: LayoutDashboard,
    roles: ['SUPER_ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'FINANCE_MANAGER', 'CRM_MANAGER'],
    section: 'Intelligence',
  },
  {
    label: 'AI Decision Engine',
    to: '/app/ai-insights',
    icon: BrainCircuit,
    roles: ['SUPER_ADMIN', 'HR_MANAGER', 'PROJECT_MANAGER', 'FINANCE_MANAGER', 'CRM_MANAGER'],
    section: 'Intelligence',
  },
  {
    label: 'HRMS & Workforce',
    to: '/app/hrms',
    icon: Users,
    roles: ['SUPER_ADMIN', 'HR_MANAGER'],
    section: 'Business Domains',
  },
  {
    label: 'Project Management',
    to: '/app/projects',
    icon: Briefcase,
    roles: ['SUPER_ADMIN', 'PROJECT_MANAGER'],
    section: 'Business Domains',
  },
  {
    label: 'Finance & FP&A',
    to: '/app/finance',
    icon: DollarSign,
    roles: ['SUPER_ADMIN', 'FINANCE_MANAGER'],
    section: 'Business Domains',
  },
  {
    label: 'CRM & Pipeline',
    to: '/app/crm',
    icon: Activity,
    roles: ['SUPER_ADMIN', 'CRM_MANAGER'],
    section: 'Business Domains',
  },
  {
    label: 'Users & Invitations',
    to: '/app/admin/users',
    icon: Shield,
    roles: ['SUPER_ADMIN'],
    section: 'Governance',
  },
  {
    label: 'Audit Logs',
    to: '/app/admin/audit-logs',
    icon: FileClock,
    roles: ['SUPER_ADMIN'],
    section: 'Governance',
  },
  {
    label: 'Org Settings',
    to: '/app/admin/settings',
    icon: Settings,
    roles: ['SUPER_ADMIN'],
    section: 'Governance',
  },
];

export function AppShell() {
  const { user, organization, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const sections = Array.from(new Set(allowedNav.map((i) => i.section || 'Menu')));

  const currentTitle =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to))?.label || 'Workspace';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
              <BrainCircuit className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <p className="text-sm font-bold tracking-tight">Nexora AI</p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {organization?.name || 'Enterprise Platform'}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-lg p-1 text-muted-foreground hover:bg-accent lg:inline-flex"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="space-y-5 p-3">
          {sections.map((section) => (
            <div key={section} className="space-y-1">
              {!collapsed && (
                <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                  {section}
                </p>
              )}
              {allowedNav
                .filter((item) => (item.section || 'Menu') === section)
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all',
                          isActive
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t p-3">
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl bg-muted/50 p-2.5',
            collapsed && 'justify-center'
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-400">
            {user.fullName.slice(0, 2).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{user.fullName}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className={cn('mt-2 w-full justify-start text-rose-500 hover:bg-rose-500/10 hover:text-rose-500', collapsed && 'justify-center px-0')}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign Out</span>}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r bg-card/70 backdrop-blur-xl transition-all duration-200 lg:block',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 border-r bg-card">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-card/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-accent lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold tracking-tight sm:text-lg">{currentTitle}</h1>
              <div className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
                <Building2 className="h-3 w-3" />
                <span>{organization?.name}</span>
                <span>•</span>
                <span>{organization?.industrySector}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge variant="default" className="hidden sm:inline-flex">
              {ROLE_LABELS[user.role]}
            </Badge>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle Light/Dark Mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate('/app/overview')}
              title="Notifications & Overview"
            >
              <Bell className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
