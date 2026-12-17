import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface DisclaimerBannerProps {
  disclaimer: string;
  limitations?: string[];
}

export function DisclaimerBanner({ disclaimer, limitations }: DisclaimerBannerProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <aside
      aria-label="Forecast limitations and health disclaimer"
      className="rounded-lg border border-[var(--note-border)] border-l-4 border-l-[var(--note-accent)] bg-[var(--note-bg)] px-5 py-3.5 text-[var(--text-primary)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-[var(--text-primary)]">
          <span className="mr-2 font-semibold uppercase tracking-wider text-[var(--note-label)]">
            Note:
          </span>
          {disclaimer}
        </p>

        {limitations && limitations.length > 0 && (
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--note-label)] hover:underline"
          >
            <span>{showDetails ? 'Hide details' : 'Forecast limitations'}</span>
            {showDetails ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {showDetails && limitations && limitations.length > 0 && (
        <ul className="mt-2.5 list-disc space-y-1 border-t border-[var(--note-border)] pt-2.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          {limitations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </aside>
  );
}
