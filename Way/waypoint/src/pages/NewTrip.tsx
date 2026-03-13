import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FilePlus, ClipboardText, DownloadSimple } from '@phosphor-icons/react';
import { IconButton, FileUpload, MarkdownPreview, Button } from '@/components/ui';
import './NewTrip.css';

export default function NewTrip() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'upload' | 'paste' | 'preview'>('upload');
  const [markdownContent, setMarkdownContent] = useState('');
  const [fileName, setFileName] = useState('');

  const handleFileUpload = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setMarkdownContent(content);
      setMode('preview');
    };
    reader.readAsText(file);
  };

  const handlePaste = () => {
    setMode('paste');
  };

  const handlePasteSubmit = () => {
    if (markdownContent.trim()) {
      setMode('preview');
    }
  };

  const handleDownloadTemplate = () => {
    const template = [
      '# Trip Itinerary',
      '',
      '## Overview',
      '**Destination**: Tokyo, Osaka',
      '**Dates**: 2026-04-01 to 2026-04-07',
      '**Travelers**: You, Alice, Bob',
      '',
      '## TODO',
      '### Connectivity',
      '- [ ] Purchase eSIM or local SIM card',
      '- [ ] Download offline maps',
      '',
      '### Gear',
      '- [ ] Pack universal adapter',
      '- [ ] Charge power bank',
      '',
      '## Current Bookings',
      '### Flights',
      '**EVA Air BR189**',
      '- Departure: HKG 08:00 → NRT 13:30',
      '- Date: 2026-04-01',
      '',
      '### Accommodations',
      '**W Osaka**',
      '- Check-in: 2026-04-03',
      '- Check-out: 2026-04-07',
      '- Nights: 4',
      '',
      '## Per Day Plan',
      '### Day 1 (2026-04-01)',
      '**08:00** - Depart Hong Kong',
      '**13:30** - Arrive Tokyo Narita',
      '**15:00** - Check-in at hotel',
      '**18:00** - Dinner at Shibuya',
      '',
      '### Day 2 (2026-04-02)',
      '**09:00** - Visit Senso-ji Temple',
      '**12:00** - Lunch at Asakusa',
      '**15:00** - Explore Akihabara',
      '',
    ].join('\n');

    const blob = new Blob([template], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trip-template.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateTrip = () => {
    // TODO: Parse markdown and create trip in database
    console.log('Creating trip from markdown:', markdownContent);
    navigate('/trips');
  };

  return (
    <main className="new-trip-page">
      <header className="new-trip-header">
        <IconButton variant="ghost" onClick={() => navigate('/trips')} ariaLabel="Go back">
          <ArrowLeft size={20} />
        </IconButton>
        <h1 className="new-trip-title">New Trip</h1>
        <div style={{ width: 40 }} />
      </header>

      <div className="new-trip-content">
        {mode === 'upload' && (
          <div className="new-trip-upload-section">
            <FileUpload
              onFileSelect={handleFileUpload}
              accept=".md,.markdown"
              maxSizeMB={5}
            />
            
            <div className="new-trip-divider">
              <span>or</span>
            </div>

            <div className="new-trip-actions">
              <Button variant="secondary" onClick={handlePaste} fullWidth>
                <ClipboardText size={18} weight="bold" />
                Paste Markdown
              </Button>
              
              <Button variant="ghost" onClick={handleDownloadTemplate} fullWidth>
                <DownloadSimple size={18} weight="bold" />
                Download Template
              </Button>
            </div>
          </div>
        )}

        {mode === 'paste' && (
          <div className="new-trip-paste-section">
            <label className="paste-label">Paste your markdown content</label>
            <textarea
              className="paste-textarea"
              value={markdownContent}
              onChange={(e) => setMarkdownContent(e.target.value)}
              placeholder="Paste your trip markdown here..."
              rows={20}
            />
            <div className="paste-actions">
              <Button variant="ghost" onClick={() => setMode('upload')}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handlePasteSubmit}>
                Preview
              </Button>
            </div>
          </div>
        )}

        {mode === 'preview' && (
          <div className="new-trip-preview-section">
            <div className="preview-header">
              <h2 className="preview-title">Preview</h2>
              {fileName && <span className="preview-filename">{fileName}</span>}
            </div>
            
            <div className="preview-content">
              <MarkdownPreview content={markdownContent} />
            </div>

            <div className="preview-actions">
              <Button variant="ghost" onClick={() => setMode('upload')}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleCreateTrip}>
                <FilePlus size={18} weight="bold" />
                Create Trip
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
