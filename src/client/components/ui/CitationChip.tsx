import * as Popover from '@radix-ui/react-popover';
import { FileCheck2, ShieldAlert } from 'lucide-react';
import type { ResearchDocument } from '../../../shared/schemas';

export interface CitationChipProps {
  docId: string;
  quote: string;
  doc?: ResearchDocument;
}

export function CitationChip({ docId, quote, doc }: CitationChipProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-md border border-sky-400/35 bg-sky-500/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-300 hover:bg-sky-500/22 cursor-pointer transition-colors align-baseline"
          aria-label={`Inspect citation ${docId}`}
        >
          <FileCheck2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{docId}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={8}
          className="z-50 w-80 max-w-[90vw] rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-1)] p-4 text-xs shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--glass-border)]">
            <span className="font-semibold text-[var(--tx-1)] truncate">
              {doc?.publisher ?? 'Verified Document'} · {docId}
            </span>
            <span className="font-mono text-[11px] text-sky-400 shrink-0">
              {doc?.trustTier ?? 'medium'} trust
            </span>
          </div>
          {doc?.title && (
            <p className="mt-2 font-medium text-[var(--tx-1)]">{doc.title}</p>
          )}
          <blockquote className="mt-2 rounded-lg bg-sky-500/8 p-2.5 text-[var(--tx-2)] italic leading-relaxed border border-sky-400/15">
            &ldquo;{quote}&rdquo;
          </blockquote>
          {doc?.demo && (
            <p className="mt-2 flex items-center gap-1 text-[11px] text-[var(--tx-3)]">
              <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Demo / Replay excerpt · Verified exact substring</span>
            </p>
          )}
          <Popover.Arrow className="fill-[var(--bg-1)]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
