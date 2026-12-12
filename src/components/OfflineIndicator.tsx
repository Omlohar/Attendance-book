import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  text: string;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ text }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 left-3 z-50 flex items-center gap-1.5 rounded-lg border-[1.5px] bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg"
      style={{ borderColor: 'var(--bd)' }}
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{text}</span>
    </div>
  );
};
