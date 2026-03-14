import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, User, Trash, X } from '@phosphor-icons/react';
import { IconButton, Footer } from '@/components/ui';
import './UserManagement.css';

interface UserData {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'user';
  invitationCode: string;
  tripCount: number;
  createdAt: string;
  lastActive: string;
  isActive: boolean;
  profileImage?: string;
}

export default function UserManagement() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [showPanel, setShowPanel] = useState(false);
  const [filterRole, setFilterRole] = useState<'all' | 'users' | 'admins'>('all');

  useEffect(() => {
    const filter = searchParams.get('filter') as 'all' | 'users' | 'admins' | null;
    if (filter && ['all', 'users', 'admins'].includes(filter)) {
      setFilterRole(filter);
    }
  }, [searchParams]);

  const [users] = useState<UserData[]>([
    {
      id: '1',
      email: 'admin@waypoint.app',
      displayName: 'Admin User',
      role: 'admin',
      invitationCode: 'ADMIN_INIT',
      tripCount: 0,
      createdAt: '2026-01-01',
      lastActive: '2 hours ago',
      isActive: true,
      profileImage: '/waypoint/profile-1.jpg',
    },
    {
      id: '2',
      email: 'alice@example.com',
      displayName: 'Alice Chen',
      role: 'user',
      invitationCode: 'WELCOME2026',
      tripCount: 5,
      createdAt: '2026-02-15',
      lastActive: '1 day ago',
      isActive: true,
      profileImage: '/waypoint/profile-2.jpg',
    },
    {
      id: '3',
      email: 'bob@example.com',
      displayName: 'Bob Smith',
      role: 'user',
      invitationCode: 'WELCOME2026',
      tripCount: 3,
      createdAt: '2026-03-01',
      lastActive: '3 days ago',
      isActive: true,
      profileImage: '/waypoint/profile-3.jpg',
    },
    {
      id: '4',
      email: 'charlie@example.com',
      displayName: 'Charlie Davis',
      role: 'user',
      invitationCode: 'BETA_ACCESS',
      tripCount: 1,
      createdAt: '2026-03-10',
      lastActive: '1 week ago',
      isActive: false,
      profileImage: '/waypoint/profile-4.jpg',
    },
  ]);

  const handleCardClick = (user: UserData) => {
    setSelectedUser(user);
    setShowPanel(true);
  };

  const handleClosePanel = () => {
    setShowPanel(false);
    setSelectedUser(null);
  };

  const handleFilterChange = (filter: 'all' | 'users' | 'admins') => {
    setFilterRole(filter);
    setSearchParams({ filter });
  };

  const filteredUsers = users.filter((user) => {
    if (filterRole === 'all') return true;
    if (filterRole === 'users') return user.role === 'user';
    if (filterRole === 'admins') return user.role === 'admin';
    return true;
  });

  const handleRoleChange = (userId: string, newRole: 'admin' | 'user') => {
    console.log('Changing role:', userId, newRole);
  };

  const handleDeactivate = (userId: string) => {
    console.log('Deactivating user:', userId);
  };

  const heroStyle = {
    backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.7) 60%, rgba(0, 0, 0, 0.9) 100%), url(/waypoint/admin-users-bg.jpg)`,
    backgroundSize: 'cover',
    backgroundPosition: '50% 50%',
  } as React.CSSProperties;

  return (
    <main className="user-management-page">
      <section className="user-hero" style={heroStyle}>
        <nav className="user-nav">
          <IconButton variant="ghost" onClick={() => navigate('/admin/dashboard')} ariaLabel="Go back">
            <ArrowLeft size={20} />
          </IconButton>
          <h1 className="user-title">User Management</h1>
          <div style={{ width: '40px' }} />
        </nav>

        <div className="user-content">
          <div className="cards-container">
            <div className="filter-pills">
              <button
                className={`filter-pill ${filterRole === 'all' ? 'active' : ''}`}
                onClick={() => handleFilterChange('all')}
              >
                All
              </button>
              <button
                className={`filter-pill ${filterRole === 'users' ? 'active' : ''}`}
                onClick={() => handleFilterChange('users')}
              >
                Users
              </button>
              <button
                className={`filter-pill ${filterRole === 'admins' ? 'active' : ''}`}
                onClick={() => handleFilterChange('admins')}
              >
                Admins
              </button>
            </div>

            <div className="horizontal-scroll">
              {filteredUsers.map((user) => (
                <article
                  key={user.id}
                  className={`user-card ${!user.isActive ? 'inactive' : ''}`}
                  onClick={() => handleCardClick(user)}
                >
                  {user.profileImage && (
                    <div className="card-profile-image" style={{ backgroundImage: `url(${user.profileImage})` }} />
                  )}
                  <div className="card-status">
                    <span className={`badge badge-${user.role === 'admin' ? 'primary' : 'default'} badge-md`}>
                      {user.role === 'admin' ? 'Admin' : 'User'}
                    </span>
                  </div>
                  <div className="card-content">
                    <div className="card-user-name">{user.displayName}</div>
                    <div className="card-user-email">{user.email}</div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <section className={`info-panel ${showPanel ? 'open' : ''}`}>
            <div className="panel-handle" />
            {selectedUser && (
              <button className="panel-close" onClick={handleClosePanel} aria-label="Close">
                <X size={20} weight="bold" />
              </button>
            )}
            <h2 className="panel-title">
              {selectedUser ? 'User Details' : 'User Management'}
            </h2>
            <div className="panel-content">
              {selectedUser ? (
                <div className="panel-content-detail">
                  <div className="detail-group">
                    <div className="detail-label">Name</div>
                    <div className="detail-value">{selectedUser.displayName}</div>
                  </div>

                  <div className="detail-group">
                    <div className="detail-label">Email</div>
                    <div className="detail-value">{selectedUser.email}</div>
                  </div>

                  <div className="detail-group">
                    <div className="detail-label">Role</div>
                    <div className="detail-value">
                      <span className={`badge badge-${selectedUser.role === 'admin' ? 'primary' : 'default'} badge-md`}>
                        {selectedUser.role === 'admin' ? 'Admin' : 'User'}
                      </span>
                    </div>
                  </div>

                  <div className="detail-group">
                    <div className="detail-label">Invitation Code</div>
                    <div className="detail-value">{selectedUser.invitationCode}</div>
                  </div>

                  <div className="detail-group">
                    <div className="detail-label">Trip Count</div>
                    <div className="detail-value">{selectedUser.tripCount} trips</div>
                  </div>

                  <div className="detail-group">
                    <div className="detail-label">Joined</div>
                    <div className="detail-value">{new Date(selectedUser.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
                  </div>

                  <div className="detail-group">
                    <div className="detail-label">Last Active</div>
                    <div className="detail-value">{selectedUser.lastActive}</div>
                  </div>

                  <div className="detail-group">
                    <div className="detail-label">Status</div>
                    <div className="detail-value">
                      <span className={`badge badge-${selectedUser.isActive ? 'success' : 'error'} badge-md`}>
                        {selectedUser.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  <div className="user-actions">
                    {selectedUser.role === 'user' && (
                      <button
                        className="action-button primary"
                        onClick={() => handleRoleChange(selectedUser.id, 'admin')}
                      >
                        <ShieldCheck size={18} weight="bold" />
                        Make Admin
                      </button>
                    )}
                    {selectedUser.role === 'admin' && selectedUser.id !== '1' && (
                      <button
                        className="action-button secondary"
                        onClick={() => handleRoleChange(selectedUser.id, 'user')}
                      >
                        <User size={18} weight="bold" />
                        Remove Admin
                      </button>
                    )}
                    {selectedUser.isActive && selectedUser.id !== '1' && (
                      <button
                        className="action-button danger"
                        onClick={() => handleDeactivate(selectedUser.id)}
                      >
                        <Trash size={18} weight="bold" />
                        Deactivate User
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="panel-placeholder">
                  Select a user card
                </div>
              )}
            </div>
          </section>
        </div>
      </section>

      <Footer />
    </main>
  );
}
