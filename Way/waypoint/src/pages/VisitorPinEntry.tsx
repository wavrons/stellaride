import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LockKey } from '@phosphor-icons/react';
import { Button } from '@/components/ui';
import './VisitorPinEntry.css';

export default function VisitorPinEntry() {
  const navigate = useNavigate();
  const { tripId = '' } = useParams();
  const [pin, setPin] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handlePinChange = (index: number, value: string) => {
    if (value.length > 1) return;
    if (value && !/^\d$/.test(value)) return;

    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);
    setError('');

    // Auto-focus next input
    if (value && index < 3) {
      const nextInput = document.getElementById(`pin-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      const prevInput = document.getElementById(`pin-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    if (/^\d{4}$/.test(pastedData)) {
      setPin(pastedData.split(''));
      setError('');
    }
  };

  const handleSubmit = async () => {
    const pinCode = pin.join('');
    if (pinCode.length !== 4) {
      setError('Please enter a 4-digit PIN');
      return;
    }

    setIsLoading(true);
    setError('');

    // TODO: Validate PIN with backend
    // Simulate API call
    setTimeout(() => {
      if (pinCode === '1234') {
        navigate(`/visitor/${tripId}/view`);
      } else {
        setError('Invalid PIN. Please try again.');
        setPin(['', '', '', '']);
        document.getElementById('pin-0')?.focus();
      }
      setIsLoading(false);
    }, 1000);
  };

  return (
    <main className="visitor-pin-page">
      <div className="pin-container">
        <div className="pin-icon-wrapper">
          <LockKey size={64} weight="duotone" className="pin-icon" />
        </div>

        <h1 className="pin-title">Enter PIN</h1>
        <p className="pin-description">
          Enter the 4-digit PIN code to view this trip
        </p>

        <div className="pin-inputs" onPaste={handlePaste}>
          {pin.map((digit, index) => (
            <input
              key={index}
              id={`pin-${index}`}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handlePinChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className={`pin-input ${error ? 'pin-input-error' : ''}`}
              autoFocus={index === 0}
            />
          ))}
        </div>

        {error && <div className="pin-error">{error}</div>}

        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={pin.join('').length !== 4 || isLoading}
          fullWidth
        >
          {isLoading ? 'Verifying...' : 'Access Trip'}
        </Button>

        <div className="pin-help">
          <p>Don't have a PIN?</p>
          <p>Ask the trip owner to share the access code with you.</p>
        </div>
      </div>
    </main>
  );
}
