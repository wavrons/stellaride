import { User } from '@phosphor-icons/react';
import './Avatar.css';

interface AvatarProps {
  src?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
  fallbackText?: string;
  className?: string;
}

export function Avatar({
  src,
  alt = 'User avatar',
  size = 'md',
  fallbackText,
  className = '',
}: AvatarProps) {
  const getFallbackContent = () => {
    if (fallbackText) {
      // Get initials from fallback text (e.g., "John Doe" -> "JD")
      const initials = fallbackText
        .split(' ')
        .map(word => word[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
      return <span className="avatar-initials">{initials}</span>;
    }
    return <User size={size === 'sm' ? 16 : size === 'lg' ? 32 : 20} weight="bold" />;
  };

  return (
    <div className={`avatar avatar-${size} ${className}`}>
      {src ? (
        <img src={src} alt={alt} className="avatar-image" />
      ) : (
        <div className="avatar-fallback">
          {getFallbackContent()}
        </div>
      )}
    </div>
  );
}
