import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Database,
  MessageSquarePlus,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { ConversationItem } from '../../types';
import { formatShortDate } from '../../utils/formatters';

interface ChatSidebarProps {
  conversations: ConversationItem[];
  activeId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  loading: boolean;
}

export function ChatSidebar({
  conversations,
  activeId,
  searchQuery,
  onSearchChange,
  onSelect,
  onCreateNew,
  onRename,
  onDelete,
  isOpenMobile,
  onCloseMobile,
  loading,
}: ChatSidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const startEdit = (conv: ConversationItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv._id);
    setEditTitle(conv.title);
  };

  const commitEdit = async (id: string) => {
    const trimmed = editTitle.trim();
    if (trimmed) {
      await onRename(id, trimmed);
    }
    setEditingId(null);
  };

  const sidebarBody = (
    <div className="flex flex-col h-full w-72 border-r border-amber-900/10 dark:border-amber-200/10 bg-white/55 dark:bg-[#120F0B]/60 backdrop-blur-2xl">
      {/* Top Action: New Chat */}
      <div className="p-4 border-b border-amber-900/10 dark:border-amber-200/10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/src/assets/images/gold_concierge_emblem_1796110851147.jpg"
              alt="DriveNest"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-xl object-cover border border-amber-700/20 dark:border-amber-300/25"
            />
            <span className="font-display font-semibold text-base tracking-tight text-stone-900 dark:text-amber-50 whitespace-nowrap">
              DriveNest
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-stone-500 hover:bg-amber-500/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onCreateNew();
            onCloseMobile();
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-stone-950 text-sm font-semibold py-2.5 px-4 shadow-md shadow-amber-500/15 transition-all cursor-pointer whitespace-nowrap"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New chat
        </button>

        {/* Search Chats */}
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search chats"
            placeholder="Search conversations…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/50 dark:bg-black/30 pl-9 pr-3 py-2 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Conversation List */}
      <nav aria-label="Conversation history" className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1">
        {loading ? (
          <div className="space-y-2 p-1">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 rounded-xl bg-amber-900/10 dark:bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
              {searchQuery ? 'No matching conversations' : 'No saved chats yet'}
            </p>
            <p className="text-xs text-stone-500 mt-1">
              {searchQuery ? 'Try another keyword.' : 'Start a new chat above to ask about rentals.'}
            </p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv._id === activeId;
            const isEditing = editingId === conv._id;

            return (
              <div
                key={conv._id}
                className={`group rounded-2xl transition-colors ${
                  isActive
                    ? 'bg-amber-500/12 dark:bg-amber-400/12 border border-amber-600/25 dark:border-amber-300/25'
                    : 'border border-transparent hover:bg-amber-900/5 dark:hover:bg-white/5'
                }`}
              >
                {isEditing ? (
                  <div className="flex items-center gap-1.5 p-2">
                    <input
                      type="text"
                      aria-label="Conversation title"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void commitEdit(conv._id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="flex-1 min-w-0 rounded-lg border border-amber-500 bg-white/80 dark:bg-stone-900 px-2 py-1 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void commitEdit(conv._id)}
                      aria-label={`Save title for ${conv.title}`}
                      className="p-1 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 rounded"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                      className="p-1 text-stone-400 hover:bg-stone-200 dark:hover:bg-white/10 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(conv._id);
                        onCloseMobile();
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p
                        className={`text-sm font-medium truncate ${
                          isActive
                            ? 'text-amber-800 dark:text-amber-300'
                            : 'text-stone-800 dark:text-stone-200'
                        }`}
                      >
                        {conv.title}
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400 font-mono-tabular mt-0.5">
                        {formatShortDate(conv.lastMessageAt)}
                      </p>
                    </button>

                    <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={(e) => startEdit(conv, e)}
                        aria-label={`Rename ${conv.title}`}
                        className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 dark:hover:text-amber-200 hover:bg-amber-500/10"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void onDelete(conv._id);
                        }}
                        aria-label={`Delete ${conv.title}`}
                        className="p-1.5 rounded-lg text-stone-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </nav>

      {/* Bottom link to Fleet & Policies Admin Portal */}
      <div className="p-3 border-t border-amber-900/10 dark:border-amber-200/10">
        <Link
          to="/admin"
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-amber-500/10 transition-colors"
        >
          <Database className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          <span className="truncate">Fleet & Policy Manager</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 h-full">{sidebarBody}</aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            aria-hidden="true"
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <aside className="relative z-10 h-full">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
}
