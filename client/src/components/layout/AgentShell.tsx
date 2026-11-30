import React from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, WifiOff } from 'lucide-react';
import { cn } from '../../lib/cn';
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
    <div className="min-h-screen flex flex-col bg-[#FAFAF9] pb-20">
      <header className="h-14 bg-white border-b border-[#E7E5E4] px-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <span className="h-6 w-6 rounded-md bg-[#EA580C] text-white text-xs font-bold flex items-center justify-center">
            R
          </span>
          <div>
            <p className="text-sm font-semibold text-stone-900 leading-none">RecoverIQ</p>
            <p className="text-[11px] text-stone-500 mt-0.5">{userName}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </header>

      {!isOnline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center gap-2 text-xs text-amber-900">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Offline mode: changes will sync when signal returns (Phase 2).</span>
        </div>
      )}

      <main className="flex-1 w-full max-w-2xl mx-auto p-4">{children}</main>

      <nav
        aria-label="Agent navigation"
        className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E7E5E4] z-30"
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
                    'min-h-[56px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150',
                    isActive ? 'text-[#EA580C]' : 'text-stone-500 hover:text-stone-900'
                  )
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
