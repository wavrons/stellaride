import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useTrips } from '@/hooks';
import { generateMarkdownTemplate } from '@/lib/markdownParser';
import {
  buildAccountBackgroundImage,
  getDisplayInitials,
} from '@/lib/visuals';
import plusCircleSvg from '@/icons/plus-circle-light.svg';
import arrowLeftSvg from '@/icons/arrow-left-light.svg';
import './NewTrip.css';

export default function NewTrip() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { createTripFromMarkdown } = useTrips();
  const [creating, setCreating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fallbackName =
    String(user?.user_metadata?.display_name || user?.user_metadata?.full_name || '') ||
    (user?.email ? user.email.split('@')[0] : 'Traveler');
  const profileAvatarUrl = String(user?.user_metadata?.avatar_url || '');
  const profileInitials = getDisplayInitials(fallbackName);

  const handleFileUpload = async (file: File) => {
    setCreating(true);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const content = e.target?.result as string;
      try {
        const trip = await createTripFromMarkdown(content);
        if (trip) {
          navigate(`/trips/${trip.id}`, { replace: true });
        } else {
          alert('Failed to create trip. Please check your markdown format.');
          setCreating(false);
        }
      } catch (error) {
        console.error('Error creating trip:', error);
        alert('Failed to create trip. Please try again.');
        setCreating(false);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const template = generateMarkdownTemplate();
    const blob = new Blob([template], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trip-template.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="new-trip-page">
      {/* Background + gradient — same as Trips */}
      <div className="nt-bg" style={{ backgroundImage: buildAccountBackgroundImage() }} />
      <div className="nt-gradient" />

      {/* Content */}
      <div className="nt-content">
        {/* Header: back + NEW TRIP + avatar */}
        <header className="nt-header">
          <button className="nt-back" onClick={() => navigate('/trips')} aria-label="Back">
            <img src={arrowLeftSvg} alt="" width={24} height={24} />
          </button>
          <h1 className="nt-title">NEW TRIP</h1>
          <div
            className={`nt-avatar${profileAvatarUrl ? ' has-image' : ''}`}
            onClick={() => navigate('/profile')}
            role="button"
            aria-label="Profile"
            style={profileAvatarUrl ? { backgroundImage: `url('${profileAvatarUrl}')` } : undefined}
          />
          {!profileAvatarUrl && <span className="nt-avatar-initials">{profileInitials}</span>}
        </header>

        {/* Upload card */}
        <div className="nt-upload-card">
          <h2 className="nt-upload-heading">
            Upload Your Markdown (.md) File
          </h2>

          <div
            className={`nt-drop-zone ${isDragging ? 'dragging' : ''} ${creating ? 'creating' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) handleFileUpload(file);
            }}
          >
            <img src={plusCircleSvg} alt="" className="nt-drop-icon" />
            <input
              type="file"
              accept=".md,.markdown,text/markdown,text/plain"
              className="nt-file-input"
              disabled={creating}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = '';
              }}
            />
            {creating && <span className="nt-creating-text">Creating trip...</span>}
          </div>
        </div>

        {/* Divider */}
        <div className="nt-divider" />

        {/* Download template button */}
        <button className="nt-template-btn" onClick={handleDownloadTemplate}>
          Download Template (.md)
        </button>
      </div>

      {/* Bottom scroll edge */}
      <div className="nt-scroll-edge" />
    </main>
  );
}
