import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useTrips, useUserRole } from '@/hooks';
import { supabase } from '@/lib/supabase';
import {
  AVATAR_MAX_BYTES,
  buildAccountBackgroundImage,
  createCenteredSquareBlob,
  SUPPORTED_IMAGE_TYPES,
} from '@/lib/visuals';
import arrowLeftSvg from '@/icons/arrow-left-light.svg';
import './Profile.css';

type ProfileView = 'account' | 'profile' | 'edit';
type CardKey = 'profile' | 'admin' | 'settings' | 'language' | 'logout' | 'deactivate';

interface UserProfile {
  display_name: string | null;
  email: string;
}

function getSingleInitial(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return '?';
  return cleaned[0].toUpperCase();
}

export default function Profile() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { trips } = useTrips();
  const { role } = useUserRole();
  const [view, setView] = useState<ProfileView>('account');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const fallbackName = useMemo(() => {
    if (userProfile?.display_name?.trim()) return userProfile.display_name.trim();
    if (user?.user_metadata?.full_name) return String(user.user_metadata.full_name);
    if (user?.email) return user.email.split('@')[0] || 'Traveler';
    return 'Traveler';
  }, [userProfile?.display_name, user?.user_metadata, user?.email]);

  const greetingName = useMemo(() => {
    if (displayName.trim()) return displayName.trim();
    return fallbackName;
  }, [displayName, fallbackName]);

  const profileInitials = useMemo(() => getSingleInitial(displayName || fallbackName), [displayName, fallbackName]);

  const primaryTripId = trips[0]?.id;

  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('display_name, email')
        .eq('id', user.id)
        .single();

      if (!error && data) {
        setUserProfile(data);
        setEmail(data.email || user.email || '');
        setDisplayName(data.display_name || fallbackName);
      } else {
        setEmail(user.email || '');
        setDisplayName(fallbackName);
      }
    };

    fetchProfile();
  }, [user, fallbackName]);

  useEffect(() => {
    setAvatarUrl(String(user?.user_metadata?.avatar_url || ''));
  }, [user?.user_metadata?.avatar_url]);

  useEffect(() => {
    return () => {
      if (avatarPreview?.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const handleAvatarSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
      window.alert('Please upload a JPG, PNG, or WEBP image.');
      return;
    }

    if (file.size > AVATAR_MAX_BYTES) {
      window.alert('Image is too large. Max file size is 5MB.');
      return;
    }

    if (avatarPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const accountCards = useMemo(() => {
    const cards: Array<{ key: CardKey; tag?: string; title: string; smallTitle?: boolean; danger?: boolean }> = [
      { key: 'profile', title: 'Profile', smallTitle: true },
      role === 'admin'
        ? { key: 'admin', tag: 'ADMIN', title: 'Manage Users' }
        : { key: 'settings', tag: 'TRIP SETTINGS', title: 'Sharing & Settings' },
      { key: 'language', title: 'Language' },
      { key: 'logout', tag: 'DANGER ZONE', title: 'Logout', danger: true },
      { key: 'deactivate', tag: 'DANGER ZONE', title: 'Deactivate Account', danger: true },
    ];
    return cards;
  }, [role]);

  const handleCardClick = async (card: CardKey) => {
    if (card === 'profile') {
      setView('profile');
      return;
    }

    if (card === 'admin') {
      navigate('/admin/dashboard');
      return;
    }

    if (card === 'settings') {
      if (primaryTripId) navigate(`/trips/${primaryTripId}/settings`);
      else navigate('/trips');
      return;
    }

    if (card === 'language') {
      window.alert('Language settings are coming soon.');
      return;
    }

    if (card === 'logout') {
      await signOut();
      navigate('/login');
      return;
    }

    window.alert('Please contact support to deactivate this account.');
  };

  const handleHeaderBack = () => {
    if (view === 'edit') {
      setView('profile');
      return;
    }

    if (view === 'profile') {
      setView('account');
      return;
    }

    navigate('/trips');
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || saving) return;

    if ((currentPassword || newPassword || confirmPassword) && newPassword !== confirmPassword) {
      window.alert('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    const nextDisplayName = displayName.trim() || 'Traveler';
    let nextAvatarUrl = avatarUrl;

    if (avatarFile) {
      try {
        const processedBlob = await createCenteredSquareBlob(avatarFile, 800, 0.9);
        const filePath = `profile-avatars/${user.id}-${Date.now()}.jpg`;

        const { error: uploadError } = await supabase.storage
          .from('trip-images')
          .upload(filePath, processedBlob, {
            contentType: 'image/jpeg',
            upsert: true,
          });

        if (uploadError) {
          throw uploadError;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from('trip-images').getPublicUrl(filePath);

        nextAvatarUrl = publicUrl;
      } catch (error) {
        console.error('Avatar upload failed:', error);
        setSaving(false);
        window.alert('Unable to upload profile image right now. Please try again.');
        return;
      }
    }

    const { error: profileError } = await supabase
      .from('user_profiles')
      .update({ display_name: nextDisplayName })
      .eq('id', user.id);

    if (profileError) {
      setSaving(false);
      window.alert('Unable to save profile right now.');
      return;
    }

    if (newPassword) {
      const { error: passwordError } = await supabase.auth.updateUser({ password: newPassword });
      if (passwordError) {
        setSaving(false);
        window.alert('Profile updated, but password update failed.');
        return;
      }
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: {
        display_name: nextDisplayName,
        avatar_url: nextAvatarUrl || null,
      },
    });

    if (metadataError) {
      setSaving(false);
      window.alert('Profile updated, but account photo sync failed.');
      return;
    }

    setUserProfile((prev) => ({
      display_name: nextDisplayName,
      email: prev?.email || email || user.email || '',
    }));
    setAvatarUrl(nextAvatarUrl);
    setAvatarFile(null);
    if (avatarPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarPreview(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSaving(false);
    setView('profile');
  };

  const displayAvatarUrl = avatarPreview || avatarUrl;

  return (
    <main className="pf-page">
      <div
        className="pf-bg"
        style={{
          backgroundImage: buildAccountBackgroundImage(),
        }}
      />
      <div className="pf-gradient" />

      <section className="pf-content">
        <header className="pf-header">
          <button className="pf-back" onClick={handleHeaderBack} aria-label="Go back">
            <img src={arrowLeftSvg} alt="" width={35} height={35} />
          </button>
          <h1 className="pf-title">
            {view === 'account'
              ? (<>Hello <span className="pf-title-name">{greetingName},</span></>)
              : 'Profile'}
          </h1>
        </header>

        {view === 'account' && (
          <div className="pf-grid">
            {accountCards.map((card) => (
              <button
                type="button"
                key={card.key}
                className={`pf-grid-card${card.danger ? ' danger' : ''}`}
                onClick={() => void handleCardClick(card.key)}
              >
                {card.tag && <span className="pf-card-tag">{card.tag}</span>}
                <span className={`pf-card-title${card.smallTitle ? ' small' : ''}`}>{card.title}</span>
              </button>
            ))}
          </div>
        )}

        {view === 'profile' && (
          <>
            <div className="pf-panel pf-panel-view">
              <div
                className={`pf-avatar${displayAvatarUrl ? ' has-image' : ' is-fallback'}`}
                style={displayAvatarUrl ? { backgroundImage: `url('${displayAvatarUrl}')` } : undefined}
              >
                {!displayAvatarUrl && <span className="pf-avatar-initials">{profileInitials}</span>}
              </div>
              <h2 className="pf-display-name">{displayName || fallbackName}</h2>
              <span className="pf-verified-badge">Verified</span>
              <div className="pf-field-block pf-field-email">
                <span className="pf-info-label">Email</span>
                <span className="pf-info-value">{email || userProfile?.email || user?.email || '—'}</span>
              </div>
              <div className="pf-field-block pf-field-password">
                <span className="pf-info-label">Password</span>
                <span className="pf-info-value">********</span>
              </div>
              <div className="pf-field-block pf-field-trips">
                <span className="pf-info-label">Trips</span>
                <span className="pf-info-value">{trips.length}</span>
              </div>
            </div>
            <div className="pf-profile-actions">
              <button type="button" className="pf-edit-btn" onClick={() => setView('edit')}>
                Edit
              </button>
            </div>
          </>
        )}

        {view === 'edit' && (
          <form className="pf-panel pf-panel-edit" onSubmit={handleSave}>
            <div className="pf-profile-top">
              <label
                className={`pf-avatar-upload${displayAvatarUrl ? ' has-image' : ' is-fallback'}`}
                style={displayAvatarUrl ? { backgroundImage: `url('${displayAvatarUrl}')` } : undefined}
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarSelect}
                />
                {!displayAvatarUrl && <span className="pf-avatar-initials">{profileInitials}</span>}
                <span className="pf-avatar-upload-hint">Tap to Upload</span>
              </label>

              <div className="pf-name-inputs">
                <input
                  className="pf-name-input"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Display name"
                />
              </div>
            </div>

            <div className="pf-field-block pf-field-block-edit">
              <span className="pf-info-label">Email</span>
              <input className="pf-input-dark" value={email || user?.email || ''} readOnly />
            </div>

            <div className="pf-field-block pf-field-block-edit">
              <span className="pf-info-label">Password</span>
              <input
                className="pf-input-dark"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="Enter current password"
              />
              <input
                className="pf-input-dark"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Enter new password"
              />
              <input
                className="pf-input-dark"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter new password again"
              />
            </div>

            <div className="pf-actions-row">
              <button type="button" className="pf-secondary-btn" onClick={() => setView('profile')}>
                Cancel
              </button>
              <button type="submit" className="pf-primary-btn" disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}
      </section>

      <div className="pf-scroll-edge" />
    </main>
  );
}
