import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCheck,
  Copy,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CarItem, MessageItem } from '../../types';
import { formatShortTime, isSafeImageSrc, SafeMessageContent } from '../../utils/formatters';
import { RichResponseCards } from './RichResponseCards';

interface MessageBubbleProps {
  message: MessageItem;
  userName: string;
  isLatestAssistant: boolean;
  feedbackRating?: 'up' | 'down';
  onFeedback: (messageId: string, rating: 'up' | 'down') => void;
  onRegenerate: () => void;
  onBookCar: (car: CarItem) => void;
  onCancelBooking: (bookingCode: string) => void;
  onQuickPrompt: (text: string) => void;
}

export function MessageBubble({
  message,
  userName,
  isLatestAssistant,
  feedbackRating,
  onFeedback,
  onRegenerate,
  onBookCar,
  onCancelBooking,
  onQuickPrompt,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const isUser = message.sender === 'user';
  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'U';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleSpeak = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content.replace(/\*\*/g, ''));
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      {isUser ? (
        <div
          aria-hidden="true"
          className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 text-stone-950 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 shadow-sm"
        >
          {initials}
        </div>
      ) : (
        <img
          src="/src/assets/images/gold_concierge_emblem_1796110851147.jpg"
          alt="DriveNest Assistant"
          referrerPolicy="no-referrer"
          className="w-8 h-8 rounded-xl object-cover border border-amber-700/20 dark:border-amber-300/25 shrink-0 mt-0.5"
        />
      )}

      {/* Content column */}
      <div className={`max-w-[85%] sm:max-w-[75%] space-y-2 ${isUser ? 'items-end flex flex-col' : ''}`}>
        <div
          className={`rounded-2xl px-4 py-3 border shadow-sm ${
            isUser
              ? 'bg-gradient-to-br from-[#B8861B] to-[#8C620D] border-amber-400/35 text-white rounded-tr-sm'
              : message.isError
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-200 rounded-tl-sm'
                : 'bg-white/60 dark:bg-[#17130E]/65 border-amber-900/15 dark:border-amber-200/15 backdrop-blur-2xl text-stone-800 dark:text-stone-100 rounded-tl-sm'
          }`}
        >
          {/* Image attachments (damage photos, receipts) */}
          {message.attachments && message.attachments.some((a) => isSafeImageSrc(a.dataUrl)) && (
            <div className="flex flex-wrap gap-2 mb-2.5">
              {message.attachments
                .filter((att) => isSafeImageSrc(att.dataUrl))
                .map((att, idx) => (
                  <img
                    key={idx}
                    src={att.dataUrl}
                    alt={att.name}
                    referrerPolicy="no-referrer"
                    className="max-h-40 rounded-xl object-cover border border-amber-200/20"
                  />
                ))}
            </div>
          )}

          {isUser ? (
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{message.content}</p>
          ) : (
            <SafeMessageContent content={message.content} />
          )}

          {!isUser && message.richData && (
            <RichResponseCards
              richData={message.richData}
              onBookCar={onBookCar}
              onCancelBooking={onCancelBooking}
              onQuickPrompt={onQuickPrompt}
            />
          )}
        </div>

        {/* Timestamp, Delivery State, and Assistant Actions */}
        <div
          className={`flex flex-wrap items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400 px-1 ${
            isUser ? 'justify-end' : 'justify-start'
          }`}
        >
          <span className="font-mono-tabular">{formatShortTime(message.createdAt)}</span>
          {isUser && (
            <span className="inline-flex items-center gap-1">
              <CheckCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              {message.deliveryStatus}
            </span>
          )}

          {!isUser && message.isError && isLatestAssistant && (
            <button
              type="button"
              onClick={onRegenerate}
              aria-label="Retry response"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}

          {!isUser && !message.isError && (
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label="Copy response"
                title="Copy message"
                className="p-1 rounded-lg hover:bg-amber-500/10 hover:text-stone-900 dark:hover:text-amber-200 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-amber-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => onFeedback(message._id, 'up')}
                aria-label="Helpful response"
                title="Helpful"
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  feedbackRating === 'up'
                    ? 'text-amber-600 dark:text-amber-300 bg-amber-500/15'
                    : 'hover:bg-amber-500/10'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onFeedback(message._id, 'down')}
                aria-label="Needs improvement"
                title="Not helpful"
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  feedbackRating === 'down'
                    ? 'text-amber-700 dark:text-amber-400 bg-amber-500/15'
                    : 'hover:bg-amber-500/10'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>

              {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                <button
                  type="button"
                  onClick={handleSpeak}
                  aria-label={speaking ? 'Stop reading aloud' : 'Read aloud'}
                  title={speaking ? 'Stop reading' : 'Read aloud'}
                  className="p-1 rounded-lg hover:bg-amber-500/10 transition-colors cursor-pointer"
                >
                  {speaking ? <VolumeX className="w-3.5 h-3.5 text-amber-500" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
              )}

              {isLatestAssistant && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  aria-label="Regenerate response"
                  title="Regenerate response"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg hover:bg-amber-500/10 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Regenerate</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Smart suggestion chips after the latest assistant reply */}
        {!isUser && isLatestAssistant && message.richData?.suggestions && message.richData.suggestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {message.richData.suggestions.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onQuickPrompt(chip)}
                className="px-3 py-1.5 rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/50 dark:bg-white/[0.04] backdrop-blur-md hover:border-amber-500/50 hover:bg-amber-500/10 text-xs font-medium text-stone-700 dark:text-amber-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                {chip}
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
