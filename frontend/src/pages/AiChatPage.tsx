import { useEffect, useId, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { askAssistant } from '../services/apiClient';
import type { LocationPoint } from '../types/api';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  viaVoice?: boolean;
}

interface AiChatPageProps {
  location: LocationPoint;
  duration: 1 | 2 | 3;
}

const QUICK_QUESTIONS = [
  'When is the cleanest time to go out today?',
  'Is the air okay for a walk right now?',
  'Why is pollution at this level today?',
  'How will air quality change over the next 24 hours?',
];

export function AiChatPage({ location, duration }: AiChatPageProps) {
  const inputId = useId();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi! Ask me anything about the air quality in ${location.name}. Type a message for a text reply, or tap Speak to ask by voice and I will answer out loud.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const speechSupported = Boolean(getSpeechRecognitionCtor());
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    setMessages([
      {
        id: `welcome-${location.name}`,
        role: 'assistant',
        text: `Hi! Ask me anything about the air quality in ${location.name}. Type a message for a text reply, or tap Speak to ask by voice and I will answer out loud.`,
      },
    ]);
    stopSpeaking();
  }, [location.name, location.lat, location.lon]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  function speakText(text: string) {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function sendQuestion(rawText: string, viaVoice: boolean) {
    const trimmed = rawText.trim();
    if (trimmed.length < 2 || loading) return;

    stopSpeaking();
    setVoiceNote(null);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      viaVoice,
    };

    const history = messages
      .filter((m) => !m.id.startsWith('welcome'))
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!viaVoice) setInput('');
    setLoading(true);

    try {
      const res = await askAssistant({
        question: trimmed,
        lat: location.lat,
        lon: location.lon,
        name: location.name,
        duration,
        history,
      });

      const replyText = res.data.answer;
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: replyText,
        },
      ]);

      // Reply in speech when the user asked by speaking
      if (viaVoice) {
        speakText(replyText);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Sorry, I could not answer right now.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errMsg,
        },
      ]);
      if (viaVoice) speakText(errMsg);
    } finally {
      setLoading(false);
    }
  }

  function handleToggleListening() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNote('Voice input is not supported in this browser. Try Chrome or Edge, or type your question.');
      return;
    }

    stopSpeaking();
    setVoiceNote(null);

    const recognition = new Ctor();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
      setIsListening(false);
      if (transcript) {
        void sendQuestion(transcript, true);
      } else {
        setVoiceNote('Did not catch anything. Please try speaking again.');
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setVoiceNote(
        event.error === 'not-allowed'
          ? 'Microphone access was blocked. Allow microphone permission to ask by voice.'
          : 'Could not hear clearly. Please try again or type your question.'
      );
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  }

  return (
    <section
      aria-label="AI Air Quality Chat"
      className="mx-auto flex max-w-3xl flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Ask AI · {location.name}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Type for a text answer, or tap Speak for a voice reply
          </p>
        </div>

        {isSpeaking && (
          <button
            type="button"
            onClick={stopSpeaking}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent)]"
          >
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            Stop speaking
          </button>
        )}
      </div>

      <div className="max-h-[420px] min-h-[280px] space-y-3 overflow-y-auto p-5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)]'
              }`}
            >
              <p>{msg.text}</p>
              {msg.viaVoice && (
                <span className="mt-1 block text-[11px] opacity-80">Asked by voice</span>
              )}
              {msg.role === 'assistant' && ttsSupported && !msg.id.startsWith('welcome') && (
                <button
                  type="button"
                  onClick={() => (isSpeaking ? stopSpeaking() : speakText(msg.text))}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Listen
                </button>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-4 py-2.5 text-sm text-[var(--text-secondary)]">
              Checking live forecast...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-[var(--border-subtle)] px-5 py-3">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => void sendQuestion(q, false)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {voiceNote && (
          <p role="status" className="mb-2 text-xs text-[var(--high-text)]">
            {voiceNote}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input, false);
          }}
          className="flex items-center gap-2"
        >
          <label htmlFor={inputId} className="sr-only">
            Type your air quality question
          </label>
          <input
            id={inputId}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isListening ? 'Listening... please speak' : 'Type a question...'}
            className="h-10 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />

          <button
            type="button"
            onClick={handleToggleListening}
            disabled={loading}
            aria-label={isListening ? 'Stop voice recording' : 'Ask by speaking'}
            title={speechSupported ? 'Ask by voice (replies in text & speech)' : 'Voice input not supported in this browser'}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
              isListening
                ? 'border-[var(--high-border)] bg-[var(--high-bg)] text-[var(--high-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)]'
            }`}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-[var(--accent)]" />}
            <span>{isListening ? 'Listening...' : 'Speak'}</span>
          </button>

          <button
            type="submit"
            disabled={loading || input.trim().length < 2}
            aria-label="Send message"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </section>
  );
}
