import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  label: string;
  iosTitle: string;
  iosSteps: string;
  closeLabel: string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  label,
  iosTitle,
  iosSteps,
  closeLabel,
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'h-7 px-2 rounded-lg border-[1.5px] bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap'
            : 'w-full h-9 rounded-lg border-[1.5px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm'
        }
        style={{ borderColor: 'var(--bd)' }}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            compact
              ? 'h-7 px-2 rounded-lg border-[1.5px] bg-white/15 hover:bg-white/25 text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap'
              : 'w-full h-9 rounded-lg border-[1.5px] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap'
          }
          style={
            compact
              ? { borderColor: 'var(--bd)' }
              : { backgroundColor: 'var(--d)', color: 'var(--t)', borderColor: 'var(--bd)' }
          }
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
            onClick={(e) => e.target === e.currentTarget && setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border-2 p-4 shadow-2xl text-left"
              style={{ backgroundColor: 'var(--in)', color: 'var(--t)', borderColor: 'var(--bd)' }}
            >
              <h3 className="font-display text-sm font-extrabold mb-1.5">{iosTitle}</h3>
              <p className="text-xs leading-relaxed opacity-90 whitespace-pre-line mb-3">{iosSteps}</p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full h-9 rounded-lg border-[1.5px] text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--p)', borderColor: 'var(--bd)' }}
              >
                {closeLabel}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
