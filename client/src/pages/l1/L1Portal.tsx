import {
  AlertOctagon,
  AlertTriangle,
  Briefcase,
  CalendarClock,
  FileCheck2,
  GitBranch,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Settings2,
  Upload,
  UserCog,
  Users,
} from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { DesktopShell, NavItem } from '../../components/layout/DesktopShell';
import { useAuth } from '../../context/AuthContext';

const L1_NAV: NavItem[] = [
  { to: '/l1', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/l1/cases', label: 'Cases', icon: Briefcase },
  { to: '/l1/upload', label: 'Upload CSV', icon: Upload },
  { to: '/l1/allocation', label: 'Allocation', icon: GitBranch },
  { to: '/l1/team', label: 'Team', icon: Users },
  { to: '/l1/map', label: 'Visits Map', icon: MapPin },
  { to: '/l1/promises', label: 'Promises', icon: CalendarClock },
  { to: '/l1/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/l1/messages', label: 'Messages', icon: MessageSquare },
  { to: '/l1/users', label: 'Users', icon: UserCog },
  { to: '/l1/rules', label: 'Rules', icon: Settings2 },
  { to: '/l1/escalations', label: 'Escalations', icon: AlertOctagon },
  { to: '/l1/audit', label: 'Audit Log', icon: FileCheck2 },
];

export function L1PortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <DesktopShell
      portalTitle="L1 Manager Portal"
      roleBadge="Senior Manager"
      userName={user?.name || 'L1 Manager'}
      navItems={L1_NAV}
      onLogout={handleLogout}
    >
      <Outlet />
    </DesktopShell>
  );
}
