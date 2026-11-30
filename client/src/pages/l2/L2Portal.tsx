import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  GitBranch,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Users,
} from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { DesktopShell, NavItem } from '../../components/layout/DesktopShell';
import { useAuth } from '../../context/AuthContext';

const L2_NAV: NavItem[] = [
  { to: '/l2', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/l2/cases', label: 'Cases', icon: Briefcase },
  { to: '/l2/allocation', label: 'Allocation', icon: GitBranch },
  { to: '/l2/team', label: 'Team', icon: Users },
  { to: '/l2/map', label: 'Visits Map', icon: MapPin },
  { to: '/l2/promises', label: 'Promises', icon: CalendarClock },
  { to: '/l2/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/l2/messages', label: 'Messages', icon: MessageSquare },
];

export function L2PortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <DesktopShell
      portalTitle="L2 Manager Portal"
      roleBadge="Team Lead"
      userName={user?.name || 'L2 Manager'}
      navItems={L2_NAV}
      onLogout={handleLogout}
    >
      <Outlet />
    </DesktopShell>
  );
}
