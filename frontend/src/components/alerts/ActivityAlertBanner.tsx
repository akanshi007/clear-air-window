import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AlertEvaluationItem } from '../../types/api';

interface ActivityAlertBannerProps {
  evaluations: AlertEvaluationItem[];
  onDismiss: (alertId: string) => void;
}

export function ActivityAlertBanner({ evaluations, onDismiss }: ActivityAlertBannerProps) {
  const triggeredList = evaluations.filter((ev) => ev.triggered);
  if (triggeredList.length === 0) return null;

  return (
    <section aria-label="Active activity air notifications" className="space-y-3">
      <AnimatePresence>
        {triggeredList.map((ev) => {
          const isRightTime = ev.condition === 'below';
          const activity = ev.activity_name?.trim() || 'your activity';

          return (
            <motion.div
              key={ev.alert_id}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              role="status"
              className={`rounded-[20px] border p-4 shadow-sm ${
                isRightTime
                  ? 'border-[var(--low-border)] bg-[var(--mint-gradient)]'
                  : 'border-[var(--high-border)] bg-[var(--high-bg)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isRightTime ? 'bg-[#16A34A] text-white' : 'bg-[#DC2626] text-white'
                    }`}
                  >
                    {isRightTime ? (
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <BellRing className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>

                  <div>
                    <h3
                      className={`text-base font-bold ${
                        isRightTime ? 'text-[var(--low-text)]' : 'text-[var(--high-text)]'
                      }`}
                    >
                      {isRightTime
                        ? `Right time for ${activity} in ${ev.location_name}!`
                        : `Air Alert in ${ev.location_name} (${activity})`}
                    </h3>
                    <p className="text-xs text-[var(--text-primary)]">{ev.message}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to="/settings"
                    className="inline-flex h-8 items-center rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Manage
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDismiss(ev.alert_id)}
                    aria-label="Dismiss notification banner"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </section>
  );
}
