import { useId, useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { askAssistant } from '../services/apiClient';
import type { AssistantResponse, LocationPoint } from '../types/api';

interface PollutionAssistantPanelProps {
  location: LocationPoint;
  duration: 1 | 2 | 3;
}

const SUGGESTED_QUESTIONS = [
  'When is the cleanest window for my activity?',
  'Why is pollution at this level today?',
  'How will PM2.5 change over the next 24 hours?',
];

export function PollutionAssistantPanel({ location, duration }: PollutionAssistantPanelProps) {
  const inputId = useId();
  const hintId = useId();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AssistantResponse | null>(null);

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 3) return;
    setLoading(true);
    setError(null);
    try {
      const res = await askAssistant({
        question: trimmed,
        lat: location.lat,
        lon: location.lon,
        name: location.name,
        duration,
      });
      setResponse(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant request failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="AI-Powered Pollution Assistant"
      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            AI Pollution Assistant
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {response?.provider === 'amazon-bedrock' ? 'Amazon Bedrock' : 'Bedrock-Ready · Grounded'}
        </span>
      </div>

      <p id={hintId} className="mt-1.5 text-xs text-[var(--text-secondary)]">
        Ask about {location.name}&rsquo;s live air quality, 24h trend, or best {duration}h window. Answers are grounded strictly on live forecast data.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => {
              setQuestion(q);
              void submitQuestion(q);
            }}
            className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(question);
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          Ask the AI Pollution Assistant
        </label>
        <input
          id={inputId}
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          aria-describedby={hintId}
          placeholder={`Ask about ${location.name}'s air quality...`}
          minLength={3}
          maxLength={400}
          required
          className="h-10 flex-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length < 3}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-semibold uppercase tracking-wider text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {loading ? 'Analyzing...' : 'Ask'}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs text-[var(--high-text)]">
          {error}
        </p>
      )}

      {response && (
        <div
          aria-live="polite"
          className="mt-4 space-y-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-4"
        >
          <p className="text-sm leading-relaxed text-[var(--text-primary)]">{response.answer}</p>
          {response.grounded_facts.length > 0 && (
            <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
              {response.grounded_facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-[var(--text-muted)]">
            {response.disclaimer} ({response.model_id})
          </p>
        </div>
      )}
    </section>
  );
}
