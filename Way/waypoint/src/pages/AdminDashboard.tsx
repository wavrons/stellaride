import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Ticket, ShieldCheck, ArrowUpRight } from '@phosphor-icons/react';
import { IconButton, Footer } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import './AdminDashboard.css';

interface Stats {
  totalUsers: number;
  invitationCodes: number;
  adminUsers: number;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'health' | 'activity'>('health');
  const [showPanel, setShowPanel] = useState(false);
  const [stats, setStats] = useState<Stats>({ totalUsers: 0, invitationCodes: 0, adminUsers: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      // Fetch total users
      const { count: totalUsers } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

      // Fetch invitation codes
      const { count: invitationCodes } = await supabase
        .from('invitation_codes')
        .select('*', { count: 'exact', head: true });

      // Fetch admin users
      const { count: adminUsers } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'admin');

      setStats({
        totalUsers: totalUsers || 0,
        invitationCodes: invitationCodes || 0,
        adminUsers: adminUsers || 0,
      });
    };

    fetchStats();
  }, []);

  const statsCards = [
    { label: 'TOTAL USERS', value: stats.totalUsers.toString(), icon: Users, path: '/admin/users', bgImage: '/admin-users-bg.jpg' },
    { label: 'INVITATION CODES', value: stats.invitationCodes.toString(), icon: Ticket, path: '/admin/invitations', bgImage: '/admin-invitations-bg.jpg' },
    { label: 'ADMIN USERS', value: stats.adminUsers.toString(), icon: ShieldCheck, path: '/admin/users', bgImage: '/admin-admins-bg.jpg' },
  ];

  const recentActivity = [
    { type: 'user_signup', user: 'alice@example.com', time: '2 hours ago', detail: 'New user registered' },
    { type: 'trip_created', user: 'bob@example.com', time: '5 hours ago', detail: 'Created trip: Tokyo Adventure' },
    { type: 'code_used', user: 'charlie@example.com', time: '1 day ago', detail: 'Used invitation code: WELCOME2026' },
    { type: 'trip_shared', user: 'alice@example.com', time: '2 days ago', detail: 'Shared trip with 2 users' },
    { type: 'user_signup', user: 'david@example.com', time: '3 days ago', detail: 'New user registered' },
  ];

  const systemHealth = [
    { metric: 'API Response Time', value: '45ms', status: 'good' },
    { metric: 'Database Connections', value: '12/100', status: 'good' },
    { metric: 'Storage Used', value: '2.3GB/100GB', status: 'good' },
    { metric: 'Active Sessions', value: '34', status: 'good' },
  ];

  const heroStyle = {
    backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.7) 60%, rgba(0, 0, 0, 0.9) 100%), url(/darkness_s-umbrella-5244883_1920.jpg)`,
    backgroundSize: 'cover',
    backgroundPosition: '50% 50%',
  } as React.CSSProperties;

  return (
    <main className="admin-dashboard-page">
      <section className="admin-hero" style={heroStyle}>
        <nav className="admin-header">
          <IconButton variant="ghost" onClick={() => navigate('/profile')} ariaLabel="Go back">
            <ArrowLeft size={20} />
          </IconButton>
          <h1 className="admin-title">Admin Dashboard</h1>
          <div style={{ width: '40px' }} />
        </nav>

        <div className="cards-container">
          <div className="horizontal-scroll">
            {statsCards.map((stat) => (
              <article
                key={stat.label}
                className="mobile-card"
                onClick={() => navigate(stat.path)}
                style={{
                  backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0) 36%, rgba(0, 0, 0, 0.52) 66%, rgba(0, 0, 0, 0.94) 100%), url(${stat.bgImage})`,
                }}
              >
                <ArrowUpRight size={24} weight="bold" className="card-route-arrow" />
                <div className="card-trip-title">{stat.value}</div>
                <div className="card-trip-subtitle">{stat.label}</div>
              </article>
            ))}
          </div>
        </div>

        <button className="info-toggle" onClick={() => setShowPanel(!showPanel)}>
          More Info
        </button>

        {showPanel && <div className="page-overlay" onClick={() => setShowPanel(false)} />}
        
        <section className={`info-panel ${showPanel ? 'open' : ''}`}>
          <div className="panel-handle" />
          <div className="panel-tabs">
            <button
              className={`panel-tab ${activeTab === 'health' ? 'active' : ''}`}
              onClick={() => setActiveTab('health')}
            >
              System Health
            </button>
            <button
              className={`panel-tab ${activeTab === 'activity' ? 'active' : ''}`}
              onClick={() => setActiveTab('activity')}
            >
              Recent Activity
            </button>
          </div>

          <div className="panel-content">
            {activeTab === 'health' && (
              <div className="health-list">
                {systemHealth.map((item) => (
                  <div key={item.metric} className="health-item">
                    <div className="health-metric">{item.metric}</div>
                    <div className="health-value">
                      <span className={`health-status ${item.status}`} />
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="activity-list">
                {recentActivity.map((activity, idx) => (
                  <div key={idx} className="activity-item">
                    <div className="activity-icon">
                      {activity.type === 'user_signup' && <Users size={16} weight="bold" />}
                      {activity.type === 'code_used' && <Ticket size={16} weight="bold" />}
                      {activity.type === 'trip_shared' && <Users size={16} weight="bold" />}
                    </div>
                    <div className="activity-content">
                      <div className="activity-user">{activity.user}</div>
                      <div className="activity-detail">{activity.detail}</div>
                    </div>
                    <div className="activity-time">{activity.time}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </section>

      <Footer />
    </main>
  );
}
