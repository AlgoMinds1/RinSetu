import { Activity, Briefcase, MapPin, User } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { AgentShell } from '../../components/layout/AgentShell';
import { NavItem } from '../../components/layout/DesktopShell';
import { useAuth } from '../../context/AuthContext';

const AGENT_NAV: NavItem[] = [
  { to: '/agent', label: 'Worklist', icon: Briefcase, end: true },
  { to: '/agent/map', label: 'Map', icon: MapPin },
  { to: '/agent/activity', label: 'Activity', icon: Activity },
  { to: '/agent/profile', label: 'Profile', icon: User },
];

export function AgentPortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <AgentShell userName={user?.name || 'Agent'} navItems={AGENT_NAV} onLogout={handleLogout}>
      <Outlet />
    </AgentShell>
  );
}
