import { useNavigate, useLocation } from 'react-router-dom';
import { House, Ticket, Users } from '@phosphor-icons/react';
import './AdminNav.css';

export function AdminNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: House },
    { path: '/admin/invitations', label: 'Invitations', icon: Ticket },
    { path: '/admin/users', label: 'Users', icon: Users },
  ];

  return (
    <nav className="admin-nav">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;
        return (
          <button
            key={item.path}
            className={`admin-nav-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <Icon size={18} weight={isActive ? 'fill' : 'regular'} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
