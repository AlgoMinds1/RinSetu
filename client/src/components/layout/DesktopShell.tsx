import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Badge } from '../ui/Badge';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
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

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E7E5E4]">
      <div className="h-14 px-5 flex items-center justify-between border-b border-[#E7E5E4]">
        <Link to="/" className="flex items-center gap-2 font-semibold text-stone-900 tracking-tight">
          <span className="h-6 w-6 rounded-md bg-[#EA580C] text-white text-xs font-bold flex items-center justify-center">
            R
          </span>
          <span>RecoverIQ</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-stone-500 hover:text-stone-900"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-[#E7E5E4] bg-stone-50/50">
        <p className="text-[11px] uppercase tracking-wider text-stone-500 font-medium">{portalTitle}</p>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-orange-50 text-[#EA580C]'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E7E5E4]">
        <div className="px-3 py-2 mb-1">
          <p className="text-xs font-medium text-stone-900 truncate">{userName}</p>
          <Badge tone="neutral" className="mt-1">
            {roleBadge}
          </Badge>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors duration-150 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAF9]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <div className="flex-1 bg-stone-900/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-[#E7E5E4] px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-stone-600 hover:bg-stone-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-stone-800">{portalTitle}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-stone-500">{userName}</span>
            <Badge tone="accent">{roleBadge}</Badge>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
