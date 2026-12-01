import React from 'react';
import type { MessageItem } from '../types';

export function formatCurrency(amount: number, currency = 'INR'): string {
  const safeNum = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(safeNum);
  } catch {
    return `${currency} ${safeNum.toLocaleString()}`;
  }
}

export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Safely renders **bold** and `code` inline tokens without raw HTML injection.
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-stone-950 dark:text-amber-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono-tabular text-[0.88em] px-1.5 py-0.5 rounded bg-amber-900/10 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Renders safe React elements for paragraphs, bullet lists, and numbered lists.
 */
export function SafeMessageContent({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keyBase: number) => {
    if (!listItems) return;
    if (listItems.ordered) {
      blocks.push(
        <ol key={`ol-${keyBase}`} className="list-decimal pl-5 space-y-1.5 my-2">
          {listItems.items.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {renderInlineTokens(item)}
            </li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`ul-${keyBase}`} className="list-disc pl-5 space-y-1.5 my-2">
          {listItems.items.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {renderInlineTokens(item)}
            </li>
          ))}
        </ul>
      );
    }
    listItems = null;
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.*)$/);

    if (bulletMatch) {
      if (listItems && listItems.ordered) flushList(idx);
      if (!listItems) listItems = { ordered: false, items: [] };
      listItems.items.push(bulletMatch[1]);
    } else if (orderedMatch) {
      if (listItems && !listItems.ordered) flushList(idx);
      if (!listItems) listItems = { ordered: true, items: [] };
      listItems.items.push(orderedMatch[1]);
    } else {
      flushList(idx);
      blocks.push(
        <p key={`p-${idx}`} className="leading-relaxed mb-2 last:mb-0">
          {renderInlineTokens(trimmed)}
        </p>
      );
    }
  });

  flushList(lines.length);
  return <div className="text-[15px]">{blocks}</div>;
}

export function exportConversationAsText(title: string, messages: MessageItem[]): void {
  const header = `DriveNest Support — Chat Transcript\nConversation: ${title}\nExported: ${new Date().toLocaleString()}\n${'='.repeat(48)}\n\n`;
  const body = messages
    .map((m) => {
      const who = m.sender === 'user' ? 'You' : 'DriveNest Assistant';
      const time = formatShortTime(m.createdAt);
      return `[${time}] ${who}:\n${m.content}\n`;
    })
    .join('\n');

  const blob = new Blob([header + body], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'drivenest-chat'}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function isSafeImageSrc(src: string | undefined): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (/^https:\/\/[^\s]+$/i.test(trimmed)) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return true;
  return false;
}
