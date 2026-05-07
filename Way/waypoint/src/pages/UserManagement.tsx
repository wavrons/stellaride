import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, User, Trash, X } from '@phosphor-icons/react';
import { IconButton, Footer } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks';
import './UserManagement.css';

interface UserData {
  id: string;
  email: string;
  display_name: string | null;
  role: 'admin' | 'user';
  invitation_code: string | null;
  created_at: string;
}

export default function UserManagement() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [showPanel, setShowPanel] = useState(false);
  const [filterRole, setFilterRole] = useState<'all' | 'users' | 'admins'>('all');
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const filter = searchParams.get('filter') as 'all' | 'users' | 'admins' | null;
    if (filter && ['all', 'users', 'admins'].includes(filter)) {
      setFilterRole(filter);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setUsers(data);
    }
    setLoading(false);
  };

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

  const handleRoleChange = async (userId: string, newRole: 'admin' | 'user') => {
    const { error } = await supabase
      .from('user_profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (!error) {
      await fetchUsers();
      if (selectedUser?.id === userId) {
        setSelectedUser({ ...selectedUser, role: newRole });
      }
    }
  };

  const handleDeactivate = async (userId: string) => {
    console.log('Deactivating user:', userId);
    // TODO: Implement user deactivation
  };

  const heroStyle = {
    backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.7) 60%, rgba(0, 0, 0, 0.9) 100%), url(/admin-users-bg.jpg)`,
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
              {loading ? (
                <div className="user-card">Loading...</div>
              ) : filteredUsers.map((user) => (
                <article
                  key={user.id}
                  className="user-card"
                  onClick={() => handleCardClick(user)}
                >
                  <div className="card-status">
                    <span className={`badge badge-${user.role === 'admin' ? 'primary' : 'default'} badge-md`}>
                      {user.role === 'admin' ? 'Admin' : 'User'}
                    </span>
                  </div>
                  <div className="card-content">
                    <div className="card-user-name">{user.display_name || 'User'}</div>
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
                    <div className="detail-value">{selectedUser.display_name || 'Not set'}</div>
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
                    <div className="detail-value">{selectedUser.invitation_code || 'N/A'}</div>
                  </div>

                  <div className="detail-group">
                    <div className="detail-label">Joined</div>
                    <div className="detail-value">{new Date(selectedUser.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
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
                    {selectedUser.role === 'admin' && selectedUser.id !== currentUser?.id && (
                      <button
                        className="action-button secondary"
                        onClick={() => handleRoleChange(selectedUser.id, 'user')}
                      >
                        <User size={18} weight="bold" />
                        Remove Admin
                      </button>
                    )}
                    {selectedUser.id !== currentUser?.id && (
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
