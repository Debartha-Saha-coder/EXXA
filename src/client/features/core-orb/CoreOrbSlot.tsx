import { useEffect, useId } from 'react';
import { useCoreStore } from './coreStore';
import { useCoreSlotStore, type OrbSlotSize } from './coreSlotStore';
import { CoreOrbFallback } from './CoreOrbFallback';
import { MOODS } from './moods';

export interface CoreOrbSlotProps {
  size?: OrbSlotSize;
  showStatusChip?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<OrbSlotSize, string> = {
  hero: 'h-52 w-52 sm:h-72 sm:w-72 lg:h-[340px] lg:w-[340px]',
  side: 'h-48 w-48 mx-auto',
  mini: 'h-24 w-24 mx-auto',
};

export function CoreOrbSlot({
  size = 'hero',
  showStatusChip = true,
  className = '',
}: CoreOrbSlotProps) {
  const slotId = useId();
  const registerSlot = useCoreSlotStore((s) => s.registerSlot);
  const unregisterSlot = useCoreSlotStore((s) => s.unregisterSlot);

  const status = useCoreStore((s) => s.status);
  const statusNote = useCoreStore((s) => s.statusNote);
  const forceFallback = useCoreStore((s) => s.forceFallback);
  const webglAvailable = useCoreStore((s) => s.webglAvailable);
  const canvasMounts = useCoreStore((s) => s.canvasMounts);

  useEffect(() => {
    registerSlot({ id: slotId, size });
    return () => unregisterSlot(slotId);
  }, [registerSlot, unregisterSlot, slotId, size]);

  const mood = MOODS[status];
  const showInteractiveFallback = forceFallback || webglAvailable === false;

  return (
    <div
      className={`pointer-events-none flex w-full max-w-full flex-col items-center gap-3 ${className}`.trim()}
      data-orb-status={status}
      data-orb-slot={size}
    >
      <div
        className={`relative flex items-center justify-center ${SIZE_CLASSES[size]}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 rounded-full blur-3xl transition-colors duration-700"
          style={{ backgroundColor: `${mood.color}22` }}
        />

        {showInteractiveFallback ? (
          <div className="pointer-events-auto">
            <CoreOrbFallback size={size} />
          </div>
        ) : (
          <div
            className={`transition-opacity duration-500 ${
              canvasMounts > 0 ? 'opacity-0' : 'opacity-80'
            }`}
          >
            <CoreOrbFallback size={size} posterOnly />
          </div>
        )}
      </div>

      {showStatusChip && (
        <div
          aria-live="polite"
          data-testid="exxa-core-status-chip"
          className="pointer-events-auto glass-solid inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-[var(--tx-2)]"
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full transition-colors duration-500"
            style={{ backgroundColor: mood.color }}
            aria-hidden="true"
          />
          <span
            className={`truncate ${
              size === 'hero' ? 'max-w-[260px]' : 'max-w-[210px]'
            }`}
          >
            Core: <strong className="font-semibold text-[var(--tx-1)]">{status}</strong>
            {statusNote ? ` · ${statusNote}` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
