import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { LogoMark } from '../ui/Logo';

interface PublicShellProps {
  children: React.ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-app text-fg">
      <header
        className={cn(
          'h-16 bg-surface sticky top-0 z-30 transition-[border-color] duration-150',
          scrolled ? 'border-b border-border' : 'border-b border-transparent'
        )}
      >
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-semibold text-fg tracking-tight">
            <LogoMark />
            <span>RecoverIQ</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-fg-secondary">
            <a
              href="/#product"
              className="hover:text-fg underline-offset-4 hover:underline transition-colors duration-150"
            >
              Product
            </a>
            <a
              href="/#portals"
              className="hover:text-fg underline-offset-4 hover:underline transition-colors duration-150"
            >
              Portals
            </a>
            <a
              href="/#how-it-works"
              className="hover:text-fg underline-offset-4 hover:underline transition-colors duration-150"
            >
              How it works
            </a>
            <Link
              to="/design"
              className="hover:text-fg underline-offset-4 hover:underline transition-colors duration-150"
            >
              Design
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-md text-sm font-medium text-fg-secondary hover:text-fg hover:bg-subtle transition-colors duration-150"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-md text-sm font-medium bg-accent text-white hover:bg-accent-hover transition-colors duration-150 active:translate-y-px"
            >
              Request access
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-sm text-fg-secondary hover:bg-subtle"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="md:hidden bg-surface border-b border-border px-4 py-3 space-y-2">
            <a href="/#product" onClick={() => setMenuOpen(false)} className="block py-2 text-sm text-fg-secondary">
              Product
            </a>
            <a href="/#portals" onClick={() => setMenuOpen(false)} className="block py-2 text-sm text-fg-secondary">
              Portals
            </a>
            <a href="/#how-it-works" onClick={() => setMenuOpen(false)} className="block py-2 text-sm text-fg-secondary">
              How it works
            </a>
            <Link to="/design" onClick={() => setMenuOpen(false)} className="block py-2 text-sm text-fg-secondary">
              Design
            </Link>
            <Link
              to="/signup"
              onClick={() => setMenuOpen(false)}
              className="block py-2 text-sm font-medium text-accent-text"
            >
              Request access
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-surface py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-fg-muted">
          <div className="flex items-center gap-2">
            <LogoMark className="h-5 w-5" />
            <span>RecoverIQ — One case. One trail. Full visibility.</span>
          </div>
          <p>Phase 1 Skeleton · Mumbai / Thane / Raigad Pilot</p>
        </div>
      </footer>
    </div>
  );
}
