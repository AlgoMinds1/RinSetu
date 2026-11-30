import { BarChart3 } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { DesktopShell, NavItem } from '../../components/layout/DesktopShell';
import { useAuth } from '../../context/AuthContext';

const EXEC_NAV: NavItem[] = [
  { to: '/executive', label: 'Dashboard', icon: BarChart3, end: true },
];

export function ExecutivePortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <DesktopShell
      portalTitle="Executive Portal"
      roleBadge="View-only"
      userName={user?.name || 'Executive'}
      navItems={EXEC_NAV}
      onLogout={handleLogout}
    >
      <Outlet />
    </DesktopShell>
  );
}
