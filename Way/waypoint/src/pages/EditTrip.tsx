import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, DownloadSimple, FileText } from '@phosphor-icons/react';
import { getTripById } from '@/data/sampleTrips';
import { buildAccountBackgroundImage } from '@/lib/visuals';
import { IconButton, Button } from '@/components/ui';
import './EditTrip.css';

export default function EditTrip() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const trip = getTripById(tripId);

  const generateMarkdown = () => {
    if (!trip) return '';

    const lines = [
      `# ${trip.title}`,
      '',
      '## Overview',
      `**Destination**: ${trip.destinations.join(', ')}`,
      `**Dates**: ${trip.startDate} to ${trip.endDate}`,
      `**Travelers**: ${trip.travelers.join(', ')}`,
      '',
      '## TODO',
      '### Essentials',
      '- [ ] Book flights',
      '- [ ] Book accommodations',
      '',
      '### Connectivity',
      '- [ ] Purchase eSIM or local SIM card',
      '- [ ] Download offline maps',
      '',
      '## Current Bookings',
      '### Flights',
    ];

    trip.flights?.forEach((flight) => {
      lines.push(`**${flight.airline} ${flight.flight_number}**`);
      lines.push(`- Departure: ${flight.departure_airport} ${flight.departure_time} → ${flight.arrival_airport} ${flight.arrival_time}`);
      lines.push(`- Date: ${trip.startDate || trip.start_date}`);
      lines.push('');
    });

    lines.push('### Accommodations');
    lines.push('**Hotel Name**');
    lines.push('- Check-in: TBD');
    lines.push('- Check-out: TBD');
    lines.push('- Nights: TBD');
    lines.push('');

    lines.push('## Per Day Plan');
    if (trip.itinerary) {
      trip.itinerary.forEach((item) => {
        lines.push(`**${item.time}** - ${item.name}`);
        if (item.description) {
          lines.push(`${item.description}`);
        }
        lines.push('');
      });
    }

    lines.push('## Shared With');
    lines.push('- alice@example.com (as Alice)');
    lines.push('- bob@example.com (as Bob)');
    lines.push('');

    return lines.join('\n');
  };

  const handleDownload = () => {
    const markdown = generateMarkdown();
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${trip?.title.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!trip) {
    return (
      <main className="edit-trip-page">
        <p>Trip not found.</p>
      </main>
    );
  }

  return (
    <main className="edit-trip-page">
      <div className="edit-bg" style={{ backgroundImage: buildAccountBackgroundImage() }} />
      <div className="edit-gradient" />

      <header className="edit-header">
        <IconButton variant="ghost" onClick={() => navigate(`/trips/${tripId}`)} ariaLabel="Go back">
          <ArrowLeft size={20} />
        </IconButton>
        <h1 className="edit-title">Edit Trip</h1>
        <div style={{ width: 40 }} />
      </header>

      <div className="edit-content">
        <div className="edit-info-card">
          <FileText size={48} weight="duotone" className="edit-icon" />
          <h2 className="edit-heading">Download & Edit</h2>
          <p className="edit-description">
            Download your trip as a Markdown file. Edit it locally with your preferred editor, 
            then re-upload it to update your trip with any changes, including comments and shared users.
          </p>

          <div className="edit-features">
            <div className="feature-item">
              <div className="feature-icon">✓</div>
              <div className="feature-text">
                <div className="feature-title">Complete Trip Data</div>
                <div className="feature-desc">Includes all bookings, itinerary, and todos</div>
              </div>
            </div>
            <div className="feature-item">
              <div className="feature-icon">✓</div>
              <div className="feature-text">
                <div className="feature-title">Comments Preserved</div>
                <div className="feature-desc">All itinerary comments included in export</div>
              </div>
            </div>
            <div className="feature-item">
              <div className="feature-icon">✓</div>
              <div className="feature-text">
                <div className="feature-title">Share Settings</div>
                <div className="feature-desc">Shared users list maintained in file</div>
              </div>
            </div>
          </div>

          <Button variant="primary" onClick={handleDownload} fullWidth>
            <DownloadSimple size={18} weight="bold" />
            Download Markdown
          </Button>
        </div>

        <div className="edit-instructions">
          <h3 className="instructions-title">How to Edit</h3>
          <ol className="instructions-list">
            <li>Download the Markdown file using the button above</li>
            <li>Open it in your favorite text editor (VS Code, Sublime, etc.)</li>
            <li>Make your changes to the trip details</li>
            <li>Save the file</li>
            <li>Go to "New Trip" and upload the edited file to update</li>
          </ol>
        </div>
      </div>
    </main>
  );
}
