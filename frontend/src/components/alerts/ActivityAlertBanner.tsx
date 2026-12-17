import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, Clock, Mail, MessageSquare, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../contexts/AppContext';
import type { AlertEvaluationItem } from '../../types/api';

interface ActivityAlertBannerProps {
  evaluations: AlertEvaluationItem[];
  onDismiss: (alertId: string) => void;
}

function fmt12(hhmm: string): string {
  const [hStr, mStr = '00'] = hhmm.split(':');
  const h = Number(hStr);
  if (!Number.isFinite(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function ActivityAlertBanner({ evaluations, onDismiss }: ActivityAlertBannerProps) {
  const { userProfile, accountUserId } = useAppContext();
  if (!userProfile || !accountUserId) return null;

  const triggeredList = evaluations.filter((ev) => ev.triggered);
  if (triggeredList.length === 0) return null;

  return (
    <section aria-label="Active activity air notifications" className="space-y-3">
      <AnimatePresence>
        {triggeredList.map((ev) => {
          const isRightTime = ev.condition === 'below';
          const metric =
            ev.pollutant === 'pm2_5' ? 'PM2.5' : ev.pollutant === 'pm10' ? 'PM10' : 'US AQI';
          const activity = ev.activity_name?.trim() || 'your outdoor activity';
          const slotLabel =
            ev.time_window_start && ev.time_window_end
              ? `${fmt12(ev.time_window_start)} – ${fmt12(ev.time_window_end)}`
              : null;

          return (
            <motion.div
              key={ev.alert_id}
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              role="status"
              className={`relative overflow-hidden rounded-[22px] border p-5 shadow-md ${
                isRightTime
                  ? 'border-[var(--low-border)] bg-[var(--mint-gradient)]'
                  : 'border-[var(--high-border)] bg-[var(--high-bg)]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <motion.span
                    animate={isRightTime ? { scale: [1, 1.08, 1] } : undefined}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className={`mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${
                      isRightTime
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-[#DC2626] text-white'
                    }`}
                  >
                    {isRightTime ? (
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <BellRing className="h-5 w-5" aria-hidden="true" />
                    )}
                  </motion.span>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                          isRightTime
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-[#DC2626] text-white'
                        }`}
                      >
                        {isRightTime ? 'Right Time Alert' : 'Air Quality Alert'}
                      </span>
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {ev.location_name}
                      </span>
                      {slotLabel && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                          <Clock className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                          {slotLabel}
                        </span>
                      )}
                    </div>

                    <h3
                      className={`text-lg font-bold tracking-tight ${
                        isRightTime ? 'text-[var(--low-text)]' : 'text-[var(--high-text)]'
                      }`}
                    >
                      {isRightTime
                        ? `This is the right time for ${activity}!`
                        : `Hold on for ${activity} — air crossed your limit`}
                    </h3>

                    <p className="text-sm text-[var(--text-primary)]">{ev.message}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-medium">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-primary)]">
                        <MessageSquare className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                        SMS:{' '}
                        {ev.sms_published
                          ? 'Dispatched via Amazon SNS'
                          : 'Local preview (add AWS keys)'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-primary)]">
                        <Mail className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                        Gmail:{' '}
                        {ev.email_published
                          ? ev.email_provider === 'gmail-smtp'
                            ? 'Sent directly to Gmail'
                            : 'Sent via Amazon SNS'
                          : 'Local preview (add SMTP / SNS)'}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        Target: {metric} {ev.condition === 'below' ? '<' : '>'} {ev.threshold}
                      </span>
                    </div>

                    {ev.preview_text && (
                      <div className="mt-2 whitespace-pre-line rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                        {ev.preview_text}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to="/settings"
                    className="inline-flex h-8 items-center rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]"
                  >
                    Manage Alerts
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
