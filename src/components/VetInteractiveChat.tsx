import React, { useRef, useState } from 'react';
import {
  AlertOctagon,
  ExternalLink,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { DogAnalysisResult, DogProfile, VetChatMessage } from '../types/canine';
import { getTranslations, type AppLanguage } from '../i18n';

interface VetInteractiveChatProps {
  language: AppLanguage;
  dogProfile: Partial<DogProfile> | null;
  analysis: DogAnalysisResult | null;
  ownerSymptoms: string;
  messages: VetChatMessage[];
  onMessagesChange: React.Dispatch<React.SetStateAction<VetChatMessage[]>>;
  onOpenEmergency: () => void;
}

export const VetInteractiveChat: React.FC<VetInteractiveChatProps> = ({
  language,
  dogProfile,
  analysis,
  ownerSymptoms,
  messages,
  onMessagesChange,
  onOpenEmergency,
}) => {
  const t = getTranslations(language);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const starterPrompts = analysis ? t.photo.chatStarterWithPhoto : t.photo.chatStarterGeneral;

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg: VetChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    onMessagesChange(nextHistory);
    setInput('');
    setChatError(null);
    setSending(true);

    try {
      const response = await fetch('/api/vet-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          dogProfile,
          analysisSummary: analysis
            ? {
                triageLevel: analysis.triageLevel,
                howDogFeels: analysis.howDogFeels,
                illnessPossibilities: analysis.illnessPossibilities,
                visualObservations: analysis.visualObservations,
              }
            : null,
          ownerSymptoms,
          language,
        }),
      });

      const rawText = await response.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        const isProxyAuthBlock = response.status === 401 || response.status === 403;
        throw new Error(
          isProxyAuthBlock
            ? `La sesión de vista previa bloqueó la petición (HTTP ${response.status}). Recarga la página o ábrela en una pestaña nueva.`
            : `El servidor devolvió una respuesta inesperada (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : `Error HTTP ${response.status}`);
      }

      const aiMsg: VetChatMessage = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        text: typeof data.reply === 'string' ? data.reply : '',
        escalateToEmergency: Boolean(data.escalateToEmergency),
        suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
          ? (data.suggestedFollowUps as string[])
          : [],
        verifiedSources: Array.isArray(data.verifiedSources)
          ? (data.verifiedSources as VetChatMessage['verifiedSources'])
          : [],
      };

      onMessagesChange((prev) => [...prev, aiMsg]);
      setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not send question.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');
  const activeSuggestions =
    messages.length === 0
      ? starterPrompts
      : lastAssistantMsg?.suggestedFollowUps && lastAssistantMsg.suggestedFollowUps.length > 0
      ? lastAssistantMsg.suggestedFollowUps
      : [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-2.5">
          <MessageSquare className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              {t.photo.chatTitle}
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{t.photo.chatSub}</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onMessagesChange([]);
              setChatError(null);
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.photo.chatClear}</span>
          </button>
        )}
      </div>

      {messages.length > 0 && (
        <div className="mt-4 max-h-[380px] space-y-3 overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-teal-700 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {msg.escalateToEmergency && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-950">
                    <div className="flex items-center gap-2 font-medium">
                      <AlertOctagon className="h-4 w-4 shrink-0 text-rose-700" />
                      <span>{t.photo.chatEmergencyWarn}</span>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenEmergency}
                      className="rounded-md bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                      {t.photo.openEmergencyBtn}
                    </button>
                  </div>
                )}

                {msg.verifiedSources && msg.verifiedSources.length > 0 && (
                  <div className="mt-2.5 border-t border-slate-200 pt-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-medium text-teal-800">
                        <ShieldCheck className="h-3.5 w-3.5" />
                      </span>
                      {msg.verifiedSources.slice(0, 3).map((src, i) => (
                        <a
                          key={i}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline hover:text-teal-800"
                        >
                          <span>{src.publisher.split(' (')[0]}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" />
                <span>{t.photo.chatThinking}</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      )}

      {activeSuggestions.length > 0 && !sending && (
        <div className="mt-4 flex flex-wrap gap-2">
          {activeSuggestions.map((promptText) => (
            <button
              key={promptText}
              type="button"
              onClick={() => sendQuestion(promptText)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/70 hover:text-teal-900"
            >
              {promptText}
            </button>
          ))}
        </div>
      )}

      {chatError && (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {chatError}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
        <input
          type="text"
          value={input}
          disabled={sending}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.photo.chatPlaceholder}
          className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          <span>{t.photo.chatSendBtn}</span>
        </button>
      </form>
    </div>
  );
};
