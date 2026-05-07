import { useState, useRef, useEffect, type ReactNode } from 'react';
import './DropdownMenu.css';

interface DropdownMenuItem {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  variant?: 'default' | 'danger';
}

interface DropdownMenuProps {
  trigger: ReactNode;
  items: DropdownMenuItem[];
  align?: 'left' | 'right';
}

export function DropdownMenu({ trigger, items, align = 'right' }: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleItemClick = (onClick: () => void) => {
    onClick();
    setIsOpen(false);
  };

  return (
    <div className="dropdown-menu" ref={menuRef}>
      <div onClick={() => setIsOpen(!isOpen)} role="button" tabIndex={0}>
        {trigger}
      </div>
      
      {isOpen && (
        <div className={`dropdown-menu-content ${align}`}>
          {items.map((item, index) => (
            <button
              key={index}
              className={`dropdown-menu-item ${item.variant || 'default'}`}
              onClick={() => handleItemClick(item.onClick)}
            >
              {item.icon && <span className="dropdown-menu-icon">{item.icon}</span>}
              <span className="dropdown-menu-label">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
