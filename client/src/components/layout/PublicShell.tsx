import React from 'react';
import { Link } from 'react-router-dom';

interface PublicShellProps {
  children: React.ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF9] text-stone-900">
      <header className="h-16 bg-white/95 border-b border-[#E7E5E4] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold text-stone-900 tracking-tight">
            <span className="h-7 w-7 rounded-md bg-[#EA580C] text-white text-xs font-bold flex items-center justify-center">
              R
            </span>
            <span>RecoverIQ</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-stone-600">
            <a href="/#product" className="hover:text-stone-900 transition-colors duration-150">
              Product
            </a>
            <a href="/#portals" className="hover:text-stone-900 transition-colors duration-150">
              Portals
            </a>
            <a href="/#how-it-works" className="hover:text-stone-900 transition-colors duration-150">
              How it works
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors duration-150"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="px-3.5 py-2 rounded-lg text-sm font-medium bg-[#EA580C] text-white hover:bg-[#C2410C] transition-colors duration-150"
            >
              Request access
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E7E5E4] bg-white py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>RecoverIQ — One case. One trail. Full visibility.</p>
          <p>Phase 1 Skeleton · Mumbai / Thane / Raigad Pilot</p>
        </div>
      </footer>
    </div>
  );
}
