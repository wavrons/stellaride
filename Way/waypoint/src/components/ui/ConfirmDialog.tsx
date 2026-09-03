import { X } from '@phosphor-icons/react';
import { Button } from './Button';
import './ConfirmDialog.css';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="confirm-dialog-overlay" onClick={onCancel}>
      <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-dialog-header">
          <h3 className="confirm-dialog-title">{title}</h3>
          <button className="confirm-dialog-close" onClick={onCancel} aria-label="Close">
            <X size={20} weight="bold" />
          </button>
        </div>
        
        <p className="confirm-dialog-message">{message}</p>
        
        <div className="confirm-dialog-actions">
          <Button variant="ghost" onClick={onCancel} fullWidth>
            {cancelText}
          </Button>
          <Button variant="primary" onClick={onConfirm} fullWidth>
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
