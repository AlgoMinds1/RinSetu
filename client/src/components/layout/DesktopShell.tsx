import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Badge } from '../ui/Badge';
import { LogoMark } from '../ui/Logo';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  end?: boolean;
}

interface DesktopShellProps {
  portalTitle: string;
  roleBadge: string;
  userName: string;
  navItems: NavItem[];
  onLogout: () => void;
  children: React.ReactNode;
}

export function DesktopShell({
  portalTitle,
  roleBadge,
  userName,
  navItems,
  onLogout,
  children,
}: DesktopShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const sidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-surface border-r border-border">
      <div className="h-14 px-4 flex items-center justify-between border-b border-border">
        <Link to="/" className="flex items-center gap-2.5 font-semibold text-fg tracking-tight overflow-hidden">
          <LogoMark />
          {(!collapsed || isMobile) && <span className="truncate">RecoverIQ</span>}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-sm text-fg-muted hover:text-fg hover:bg-subtle"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="p-1.5 rounded-sm text-fg-muted hover:text-fg hover:bg-subtle transition-colors duration-150 cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        )}
      </div>

      {(!collapsed || isMobile) && (
        <div className="px-4 py-2.5 border-b border-border bg-subtle">
          <p className="text-xs uppercase tracking-wider text-fg-muted font-medium">{portalTitle}</p>
        </div>
      )}

      <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={collapsed && !isMobile ? item.label : undefined}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-2.5 px-3 py-2 rounded-sm text-sm font-medium transition-colors duration-150 ease-out',
                  collapsed && !isMobile && 'justify-center px-2',
                  isActive
                    ? 'bg-accent-tint text-accent-text'
                    : 'text-fg-secondary hover:bg-subtle hover:text-fg'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-accent"
                    />
                  )}
                  <Icon
                    className={cn('h-4 w-4 shrink-0', isActive ? 'text-accent' : 'text-fg-muted')}
                    strokeWidth={1.75}
                  />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border">
        {(!collapsed || isMobile) && (
          <div className="px-2 py-1.5 mb-1.5">
            <p className="text-xs font-medium text-fg truncate">{userName}</p>
            <Badge dot tone="neutral" className="mt-1">
              {roleBadge}
            </Badge>
          </div>
        )}
        <button
          type="button"
          onClick={onLogout}
          title={collapsed && !isMobile ? 'Sign out' : undefined}
          className={cn(
            'w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs font-medium text-fg-secondary hover:bg-subtle hover:text-fg transition-colors duration-150 cursor-pointer',
            collapsed && !isMobile && 'justify-center px-2'
          )}
        >
          <LogOut className="h-4 w-4 text-fg-muted shrink-0" strokeWidth={1.75} />
          {(!collapsed || isMobile) && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-app">
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-150 ease-out',
          collapsed ? 'w-16' : 'w-60'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-overlay">{sidebarContent(true)}</div>
          <div className="flex-1 bg-ink/35" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-surface border-b border-border px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-sm text-fg-secondary hover:bg-subtle"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <span className="text-sm font-medium text-fg">{portalTitle}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-fg-secondary">{userName}</span>
            <Badge dot tone="accent">
              {roleBadge}
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto animate-page-in">{children}</main>
      </div>
    </div>
  );
}
