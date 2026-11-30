import React from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, WifiOff } from 'lucide-react';
import { cn } from '../../lib/cn';
import { LogoMark } from '../ui/Logo';
import { NavItem } from './DesktopShell';

interface AgentShellProps {
  userName: string;
  navItems: NavItem[];
  onLogout: () => void;
  children: React.ReactNode;
}

export function AgentShell({ userName, navItems, onLogout, children }: AgentShellProps) {
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  return (
    <div className="min-h-screen flex flex-col bg-app pb-20">
      <header className="h-14 bg-surface border-b border-border px-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <div>
            <p className="text-sm font-semibold text-fg leading-none">RecoverIQ</p>
            <p className="text-xs text-fg-muted mt-0.5">{userName}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="h-11 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-fg-secondary hover:text-fg cursor-pointer transition-colors duration-150"
        >
          <LogOut className="h-4 w-4 text-fg-muted" strokeWidth={1.75} />
          <span>Sign out</span>
        </button>
      </header>

      {!isOnline && (
        <div className="bg-warning-bg border-b border-warning-border px-4 py-2 flex items-center gap-2 text-xs text-warning-text">
          <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>Offline mode: changes will sync when signal returns (Phase 2).</span>
        </div>
      )}

      <main className="flex-1 w-full max-w-2xl mx-auto p-4 animate-page-in">{children}</main>

      <nav
        aria-label="Agent navigation"
        className="fixed bottom-0 inset-x-0 bg-surface border-t border-border z-30 pb-safe"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'relative h-14 flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-150',
                    isActive ? 'text-accent-text' : 'text-fg-muted hover:text-fg'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span aria-hidden="true" className="absolute top-0 inset-x-4 h-0.5 bg-accent rounded-full" />
                    )}
                    <Icon className={cn('h-5 w-5', isActive ? 'text-accent' : 'text-fg-muted')} strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
