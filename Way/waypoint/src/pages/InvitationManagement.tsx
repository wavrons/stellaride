import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Copy, Trash, Check, X } from '@phosphor-icons/react';
import { IconButton, Button, Input, Footer } from '@/components/ui';
import './InvitationManagement.css';

interface InvitationCode {
  id: string;
  code: string;
  maxUses: number;
  currentUses: number;
  expiresAt: string | null;
  createdAt: string;
  isActive: boolean;
}

export default function InvitationManagement() {
  const navigate = useNavigate();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [maxUses, setMaxUses] = useState('1');
  const [expiresIn, setExpiresIn] = useState('30');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<InvitationCode | null>(null);
  const [showPanel, setShowPanel] = useState(false);

  const [codes] = useState<InvitationCode[]>([
    {
      id: '1',
      code: 'WELCOME2026',
      maxUses: 10,
      currentUses: 7,
      expiresAt: '2026-04-01',
      createdAt: '2026-03-01',
      isActive: true,
    },
    {
      id: '2',
      code: 'BETA_ACCESS',
      maxUses: 5,
      currentUses: 5,
      expiresAt: null,
      createdAt: '2026-02-15',
      isActive: false,
    },
    {
      id: '3',
      code: 'FRIENDS_ONLY',
      maxUses: 20,
      currentUses: 3,
      expiresAt: '2026-06-01',
      createdAt: '2026-03-10',
      isActive: true,
    },
  ]);

  const handleCreateCode = () => {
    console.log('Creating code:', { newCode, maxUses, expiresIn });
    setShowCreateForm(false);
    setNewCode('');
    setMaxUses('1');
    setExpiresIn('30');
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleDeactivate = (id: string) => {
    console.log('Deactivating code:', id);
  };

  const handleCardClick = (code: InvitationCode) => {
    setSelectedCode(code);
    setShowCreateForm(false);
    setShowPanel(true);
  };

  const handleClosePanel = () => {
    setShowPanel(false);
    setShowCreateForm(false);
    setSelectedCode(null);
  };

  const isFormValid = () => {
    const maxUsesNum = parseInt(maxUses);
    const expiresInNum = parseInt(expiresIn);
    return maxUsesNum > 0 && expiresInNum > 0;
  };

  const heroStyle = {
    backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.3) 0%, rgba(0, 0, 0, 0.7) 60%, rgba(0, 0, 0, 0.9) 100%), url(/waypoint/admin-invitations-bg.jpg)`,
    backgroundSize: 'cover',
    backgroundPosition: '50% 50%',
  } as React.CSSProperties;

  return (
    <main className="invitation-management-page">
      <section className="invitation-hero" style={heroStyle}>
        <nav className="invitation-nav">
          <IconButton variant="ghost" onClick={() => navigate('/admin/dashboard')} ariaLabel="Go back">
            <ArrowLeft size={20} />
          </IconButton>
          <h1 className="invitation-title">Invitation Details</h1>
          <div style={{ width: '40px' }} />
        </nav>

        <div className="invitation-content">
        <div className="cards-container">
          <div className="horizontal-scroll">
            <article
              className="invitation-card create-card"
              onClick={() => {
                setShowCreateForm(true);
                setSelectedCode(null);
                setShowPanel(true);
              }}
            >
              <div className="create-card-content">
                <Plus size={48} weight="bold" />
              </div>
            </article>

            {codes.map((code) => (
              <article
                key={code.id}
                className={`invitation-card ${!code.isActive ? 'inactive' : ''}`}
                onClick={() => handleCardClick(code)}
              >
                <div className="card-status">
                  <span className={`badge badge-${!code.isActive ? 'default' : code.currentUses >= code.maxUses ? 'error' : 'success'} badge-md`}>
                    {!code.isActive ? 'Inactive' : code.currentUses >= code.maxUses ? 'Full' : 'Active'}
                  </span>
                </div>
                <div className="card-content">
                  <div className="card-code-title">{code.code}</div>
                  <div className="card-code-subtitle">
                    {code.expiresAt ? `Expires ${new Date(code.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'No expiry'}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
        
        <section className={`info-panel ${showPanel ? 'open' : ''}`}>
          <div className="panel-handle" />
          {(showCreateForm || selectedCode) && (
            <button className="panel-close" onClick={handleClosePanel} aria-label="Close">
              <X size={20} weight="bold" />
            </button>
          )}
          <h2 className="panel-title">
            {showCreateForm ? 'Create New Code' : selectedCode ? 'Invitation Details' : 'Invitation Details'}
          </h2>
          <div className="panel-content">
            {showCreateForm ? (
              <>
                <div className="form-fields-panel">
                  <Input
                    label="Code (leave empty for auto-generate)"
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="CUSTOM_CODE"
                    fullWidth
                  />
                  <Input
                    label="Maximum Uses"
                    type="number"
                    value={maxUses}
                    onChange={(e) => setMaxUses(e.target.value)}
                    placeholder="1"
                    min="1"
                    fullWidth
                  />
                  <Input
                    label="Expires In (days)"
                    type="number"
                    value={expiresIn}
                    onChange={(e) => setExpiresIn(e.target.value)}
                    placeholder="30"
                    min="1"
                    fullWidth
                  />
                </div>
                <div className="form-actions">
                  <Button 
                    variant="primary" 
                    onClick={handleCreateCode}
                    disabled={!isFormValid()}
                  >
                    <Plus size={18} weight="bold" />
                    Create Code
                  </Button>
                </div>
              </>
            ) : selectedCode ? (
              <div className="panel-content-detail">
                <div className="detail-group">
                  <div className="detail-label">Code</div>
                  <div className="detail-value code-value">
                    {selectedCode.code}
                    <button
                      className="copy-button"
                      onClick={() => handleCopyCode(selectedCode.code)}
                    >
                      {copiedCode === selectedCode.code ? (
                        <Check size={16} weight="bold" />
                      ) : (
                        <Copy size={16} weight="bold" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="detail-group">
                  <div className="detail-label">Status</div>
                  <div className="detail-value">
                    <span className={`badge badge-${!selectedCode.isActive ? 'default' : selectedCode.currentUses >= selectedCode.maxUses ? 'error' : 'success'} badge-md`}>
                      {!selectedCode.isActive ? 'Inactive' : selectedCode.currentUses >= selectedCode.maxUses ? 'Full' : 'Active'}
                    </span>
                  </div>
                </div>

                <div className="detail-group">
                  <div className="detail-label">Usage</div>
                  <div className="detail-value">{selectedCode.currentUses} / {selectedCode.maxUses} uses</div>
                </div>

                <div className="detail-group">
                  <div className="detail-label">Created</div>
                  <div className="detail-value">{new Date(selectedCode.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
                </div>

                <div className="detail-group">
                  <div className="detail-label">Expires</div>
                  <div className="detail-value">
                    {selectedCode.expiresAt ? new Date(selectedCode.expiresAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Never'}
                  </div>
                </div>

                {selectedCode.isActive && (
                  <button
                    className="deactivate-button"
                    onClick={() => handleDeactivate(selectedCode.id)}
                  >
                    <Trash size={18} weight="bold" />
                    Deactivate Code
                  </button>
                )}
              </div>
            ) : (
              <div className="panel-placeholder">
                Select an invitation card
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
