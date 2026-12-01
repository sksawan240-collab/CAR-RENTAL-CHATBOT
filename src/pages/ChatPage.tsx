import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  CalendarCheck,
  CarFront,
  ChevronDown,
  Database,
  Download,
  Eraser,
  FileCheck2,
  Headphones,
  ImagePlus,
  LogOut,
  Menu,
  Mic,
  MicOff,
  Moon,
  RefreshCw,
  Send,
  ShieldAlert,
  Sun,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { BookingModal } from '../components/chat/BookingModal';
import { ChatSidebar } from '../components/chat/ChatSidebar';
import { MessageBubble } from '../components/chat/MessageBubble';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  api,
  extractApiError,
  regenerateChatReply,
  streamChatMessage,
} from '../services/api';
import type {
  AttachmentItem,
  BookingItem,
  CarItem,
  ConversationItem,
  FeedbackItem,
  MessageItem,
} from '../types';
import { exportConversationAsText, SafeMessageContent } from '../utils/formatters';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const GUIDED_ACTIONS = [
  { label: 'Book a car', prompt: 'I would like to book a car. What vehicles are available?', icon: CarFront },
  { label: 'Check my booking', prompt: 'Can you check my current bookings?', icon: CalendarCheck },
  { label: 'Cancel / modify booking', prompt: 'I need to cancel or extend my booking.', icon: RefreshCw },
  { label: 'Pricing & offers', prompt: 'What are your car rental prices, deposits, and loyalty offers?', icon: Tag },
  { label: 'Documents needed', prompt: 'What documents and driving licence rules do I need to rent a car?', icon: FileCheck2 },
  { label: 'Report an issue', prompt: 'I want to report a vehicle issue or damage.', icon: ShieldAlert },
  { label: 'Talk to a human agent', prompt: 'Please connect me to a human support agent.', icon: Headphones },
];

export default function ChatPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, 'up' | 'down'>>({});
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingStatus, setStreamingStatus] = useState('');
  const [streamingText, setStreamingText] = useState('');
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [bookingCar, setBookingCar] = useState<CarItem | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  const activeConversation = conversations.find((c) => c._id === activeConvId) || null;

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  // Load conversation list
  const fetchConversations = useCallback(
    async (query = '') => {
      try {
        const res = await api.get<{ conversations: ConversationItem[] }>('/chat/conversations', {
          params: query ? { q: query } : undefined,
        });
        setConversations(res.data.conversations);
        if (!activeConvId && res.data.conversations.length > 0) {
          setActiveConvId(res.data.conversations[0]._id);
        }
      } catch (err) {
        showToast(extractApiError(err, 'Failed to load conversations.'), 'error');
      } finally {
        setLoadingConvs(false);
      }
    },
    [activeConvId, showToast]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchConversations(searchQuery);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchQuery, fetchConversations]);

  // Load messages for active conversation
  const fetchMessages = useCallback(
    async (convId: string) => {
      setLoadingMsgs(true);
      try {
        const res = await api.get<{ messages: MessageItem[]; feedback: FeedbackItem[] }>(
          `/chat/conversations/${convId}/messages`
        );
        setMessages(res.data.messages);
        const fb: Record<string, 'up' | 'down'> = {};
        for (const item of res.data.feedback) {
          fb[item.message] = item.rating;
        }
        setFeedbackMap(fb);
        window.setTimeout(() => scrollToBottom(false), 60);
      } catch (err) {
        showToast(extractApiError(err, 'Could not load chat history.'), 'error');
      } finally {
        setLoadingMsgs(false);
      }
    },
    [scrollToBottom, showToast]
  );

  useEffect(() => {
    if (activeConvId) {
      void fetchMessages(activeConvId);
    } else {
      setMessages([]);
      setFeedbackMap({});
    }
  }, [activeConvId, fetchMessages]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 180);
  };

  const handleCreateNewChat = async (): Promise<string | null> => {
    try {
      const res = await api.post<{ conversation: ConversationItem }>('/chat/conversations', {
        title: 'New Support Chat',
      });
      const created = res.data.conversation;
      setConversations((prev) => [created, ...prev]);
      setActiveConvId(created._id);
      setMessages([]);
      return created._id;
    } catch (err) {
      showToast(extractApiError(err, 'Could not create new chat.'), 'error');
      return null;
    }
  };

  const handleRenameConversation = async (id: string, title: string) => {
    try {
      const res = await api.patch<{ conversation: ConversationItem }>(`/chat/conversations/${id}`, {
        title,
      });
      setConversations((prev) => prev.map((c) => (c._id === id ? res.data.conversation : c)));
      showToast('Chat renamed.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not rename chat.'), 'error');
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await api.delete(`/chat/conversations/${id}`);
      const remaining = conversations.filter((c) => c._id !== id);
      setConversations(remaining);
      if (activeConvId === id) {
        setActiveConvId(remaining[0]?._id || null);
      }
      showToast('Conversation deleted.', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Could not delete conversation.'), 'error');
    }
  };

  const handleClearChat = async () => {
    if (!activeConvId || messages.length === 0) return;
    try {
      await api.delete(`/chat/conversations/${activeConvId}/messages`);
      setMessages([]);
      setFeedbackMap({});
      showToast('Chat history cleared.', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Could not clear chat.'), 'error');
    }
  };

  const sendMessageText = async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    const filesToSend = overrideText ? [] : attachments;
    if ((!textToSend && filesToSend.length === 0) || isStreaming) return;

    let targetConvId = activeConvId;
    if (!targetConvId) {
      targetConvId = await handleCreateNewChat();
      if (!targetConvId) return;
    }

    if (!overrideText) {
      setInput('');
      setAttachments([]);
    }

    setIsStreaming(true);
    setStreamingStatus('DriveNest Assistant is typing…');
    setStreamingText('');
    window.setTimeout(() => scrollToBottom(true), 40);

    try {
      await streamChatMessage(
        targetConvId,
        { content: textToSend, attachments: filesToSend },
        {
          onUserMessage: ({ message, conversation }) => {
            setMessages((prev) => [...prev, message]);
            setConversations((prev) =>
              [conversation, ...prev.filter((c) => c._id !== conversation._id)]
            );
            window.setTimeout(() => scrollToBottom(true), 30);
          },
          onStatus: (statusText) => {
            setStreamingStatus(statusText || 'DriveNest Assistant is typing…');
          },
          onDelta: (delta) => {
            setStreamingText((prev) => prev + delta);
            window.setTimeout(() => scrollToBottom(false), 15);
          },
          onDone: (assistantMsg) => {
            setMessages((prev) => [...prev, assistantMsg]);
            setStreamingText('');
            setStreamingStatus('');
            setIsStreaming(false);
            window.setTimeout(() => scrollToBottom(true), 40);
          },
          onError: (errText, savedErrMsg) => {
            if (savedErrMsg) {
              setMessages((prev) => [...prev, savedErrMsg]);
            }
            showToast(errText, 'error');
            setStreamingText('');
            setStreamingStatus('');
            setIsStreaming(false);
          },
        }
      );
    } catch (err) {
      const msg = extractApiError(err, 'Failed to send message.');
      showToast(msg, 'error');
      setStreamingText('');
      setStreamingStatus('');
      setIsStreaming(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeConvId || isStreaming) return;
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      return last?.sender === 'assistant' ? prev.slice(0, -1) : prev;
    });

    setIsStreaming(true);
    setStreamingStatus('Regenerating response…');
    setStreamingText('');

    try {
      await regenerateChatReply(activeConvId, {
        onStatus: (statusText) => setStreamingStatus(statusText),
        onDelta: (delta) => setStreamingText((prev) => prev + delta),
        onDone: (assistantMsg) => {
          setMessages((prev) => [...prev, assistantMsg]);
          setStreamingText('');
          setStreamingStatus('');
          setIsStreaming(false);
        },
        onError: (errText) => {
          showToast(errText, 'error');
          setStreamingText('');
          setStreamingStatus('');
          setIsStreaming(false);
        },
      });
    } catch (err) {
      showToast(extractApiError(err, 'Could not regenerate response.'), 'error');
      setIsStreaming(false);
    }
  };

  const handleFeedback = async (messageId: string, rating: 'up' | 'down') => {
    if (!activeConvId) return;
    try {
      await api.post(`/chat/messages/${messageId}/feedback`, {
        conversationId: activeConvId,
        rating,
      });
      setFeedbackMap((prev) => ({ ...prev, [messageId]: rating }));
      showToast(rating === 'up' ? 'Thanks for your feedback!' : 'Feedback recorded — we will improve.', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Could not save feedback.'), 'error');
    }
  };

  const handleCancelBookingFromCard = async (bookingCode: string) => {
    try {
      await api.patch(`/rental/bookings/${bookingCode}/cancel`);
      showToast(`Booking ${bookingCode} cancelled.`, 'info');
      void sendMessageText(`I just cancelled booking ${bookingCode}. Please confirm the status.`);
    } catch (err) {
      showToast(extractApiError(err, 'Could not cancel booking.'), 'error');
    }
  };

  const handleBookedCar = (booking: BookingItem) => {
    setBookingCar(null);
    void sendMessageText(
      `I confirmed booking ${booking.bookingCode}. Please show my updated booking summary and pickup steps.`
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please attach an image file (JPG, PNG, WEBP) for damage inspection.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be smaller than 2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        setAttachments((prev) => [
          ...prev.slice(0, 2),
          { name: file.name, mimeType: file.type, size: file.size, dataUrl },
        ]);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleVoiceInput = () => {
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Voice input is not supported in this browser.', 'error');
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setIsRecording(false);
      showToast('Microphone capture failed or permission was denied.', 'error');
    };
    rec.onend = () => setIsRecording(false);

    recognitionRef.current = rec;
    setIsRecording(true);
    rec.start();
  };

  const handleLogout = async () => {
    await logout();
    showToast('Signed out cleanly.', 'info');
    navigate('/login', { replace: true });
  };

  const lastAssistantId = [...messages].reverse().find((m) => m.sender === 'assistant')?._id;

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-gradient-to-br from-[#FAF7F0] via-[#F4EEE2] to-[#EFE7D6] dark:from-[#090806] dark:via-[#120F0B] dark:to-[#080705] text-stone-900 dark:text-stone-100">
      {/* Subtle golden-hour luxury car backdrop tint for transparent depth */}
      <img
        src="/src/assets/images/gold_car_backdrop_1796110851253.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-[0.08] dark:opacity-[0.14]"
      />

      {/* Left Sidebar */}
      <ChatSidebar
        conversations={conversations}
        activeId={activeConvId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelect={setActiveConvId}
        onCreateNew={() => void handleCreateNewChat()}
        onRename={handleRenameConversation}
        onDelete={handleDeleteConversation}
        isOpenMobile={sidebarOpenMobile}
        onCloseMobile={() => setSidebarOpenMobile(false)}
        loading={loadingConvs}
      />

      {/* Main Chat Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 h-full">
        {/* Header */}
        <header className="relative z-30 flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 border-b border-amber-900/10 dark:border-amber-200/10 bg-white/50 dark:bg-[#120F0B]/50 backdrop-blur-2xl">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpenMobile(true)}
              aria-label="Open conversations menu"
              className="lg:hidden p-2 rounded-xl border border-amber-900/15 dark:border-amber-200/15 hover:bg-amber-500/10"
            >
              <Menu className="w-4 h-4" />
            </button>

            <img
              src="/src/assets/images/gold_concierge_emblem_1796110851147.jpg"
              alt="DriveNest Assistant"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl object-cover border border-amber-700/20 dark:border-amber-300/25 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-semibold text-stone-900 dark:text-amber-50 truncate">
                DriveNest Assistant
              </h1>
              <p className="text-xs text-amber-700 dark:text-amber-300 truncate">
                {isStreaming ? streamingStatus || 'Typing…' : 'Online · Car Rental Support'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {messages.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    exportConversationAsText(activeConversation?.title || 'DriveNest Chat', messages)
                  }
                  aria-label="Export chat transcript"
                  title="Export chat"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-900/15 dark:border-amber-200/15 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-amber-500/10 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearChat()}
                  aria-label="Clear chat messages"
                  title="Clear chat"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-900/15 dark:border-amber-200/15 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-amber-500/10 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Clear chat</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/40 dark:bg-white/[0.04] hover:bg-amber-500/10 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-stone-700" />}
            </button>

            {/* User Profile & Logout Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                aria-expanded={userMenuOpen}
                aria-label="User account menu"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/45 dark:bg-white/[0.04] hover:bg-amber-500/10 transition-colors cursor-pointer"
              >
                <UserIcon className="w-4 h-4 text-amber-700 dark:text-amber-300" />
                <span className="hidden md:inline text-xs font-medium max-w-[120px] truncate">
                  {user?.fullName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    onClick={() => setUserMenuOpen(false)}
                    className="fixed inset-0 z-20"
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-60 z-30 rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/85 dark:bg-[#16120D]/90 backdrop-blur-2xl shadow-xl p-2 space-y-1">
                    <div className="px-3 py-2 border-b border-amber-900/10 dark:border-amber-200/10">
                      <p className="text-xs font-semibold text-stone-900 dark:text-amber-50 truncate">
                        {user?.fullName}
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                        {user?.email}
                      </p>
                    </div>

                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-amber-500/10"
                    >
                      <Database className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      Fleet & Policy Manager
                    </Link>

                    {messages.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            exportConversationAsText(activeConversation?.title || 'DriveNest Chat', messages);
                            setUserMenuOpen(false);
                          }}
                          className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-amber-500/10 text-left"
                        >
                          <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          Export chat
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void handleClearChat();
                            setUserMenuOpen(false);
                          }}
                          className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-amber-500/10 text-left"
                        >
                          <Eraser className="w-4 h-4 text-stone-500" />
                          Clear chat
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-amber-500/10 text-left"
                    >
                      {theme === 'dark' ? (
                        <Sun className="w-4 h-4 text-amber-300" />
                      ) : (
                        <Moon className="w-4 h-4 text-stone-600" />
                      )}
                      {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Chat Stream / Welcome Screen */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="relative flex-1 overflow-y-auto custom-scrollbar px-4 sm:px-6 py-6"
        >
          <div className="max-w-4xl mx-auto space-y-6">
            {loadingMsgs ? (
              <div className="space-y-4 py-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className={`h-20 rounded-2xl bg-amber-900/10 dark:bg-white/5 animate-pulse ${
                      n % 2 === 0 ? 'ml-auto w-2/3' : 'w-3/4'
                    }`}
                  />
                ))}
              </div>
            ) : messages.length === 0 && !isStreaming ? (
              /* Welcome Screen */
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="py-6 sm:py-10 space-y-8"
              >
                <div className="rounded-3xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-[#14110D]/55 backdrop-blur-2xl p-6 sm:p-8 shadow-lg">
                  <div className="flex items-start gap-4">
                    <img
                      src="/src/assets/images/gold_concierge_emblem_1796110851147.jpg"
                      alt="DriveNest Assistant"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-2xl object-cover border border-amber-700/20 dark:border-amber-300/25 shrink-0"
                    />
                    <div className="space-y-2">
                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-stone-900 dark:text-amber-50 text-balance">
                        Hello {user?.fullName}, how can I help with your rental today?
                      </h2>
                      <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
                        Ask about available vehicles, daily rates, deposits, driving licence requirements, insurance plans, booking changes, or report a roadside issue. Every reply uses live records from DriveNest.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Guided Quick-Action Chips */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-stone-500 dark:text-stone-400 px-1">
                    Quick Support Actions
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {GUIDED_ACTIONS.map((action) => {
                      const Icon = action.icon;
                      return (
                        <button
                          key={action.label}
                          type="button"
                          onClick={() => void sendMessageText(action.prompt)}
                          className="flex items-center gap-3 rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/50 dark:bg-[#14110D]/50 backdrop-blur-xl hover:border-amber-500/50 hover:bg-amber-500/10 px-4 py-3.5 text-left transition-all cursor-pointer group"
                        >
                          <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-medium text-stone-800 dark:text-stone-100 whitespace-nowrap truncate">
                            {action.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : (
              /* Messages List */
              <div className="space-y-5 pb-4">
                {messages.map((msg) => (
                  <MessageBubble
                    key={msg._id}
                    message={msg}
                    userName={user?.fullName || 'Customer'}
                    isLatestAssistant={msg._id === lastAssistantId && !isStreaming}
                    feedbackRating={feedbackMap[msg._id]}
                    onFeedback={(id, r) => void handleFeedback(id, r)}
                    onRegenerate={() => void handleRegenerate()}
                    onBookCar={(car) => setBookingCar(car)}
                    onCancelBooking={(code) => void handleCancelBookingFromCard(code)}
                    onQuickPrompt={(txt) => void sendMessageText(txt)}
                  />
                ))}

                {/* Streaming Typing Bubble */}
                {isStreaming && (
                  <div className="flex gap-3">
                    <img
                      src="/src/assets/images/gold_concierge_emblem_1796110851147.jpg"
                      alt="DriveNest Assistant"
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-xl object-cover border border-amber-700/20 dark:border-amber-300/25 shrink-0 mt-0.5"
                    />
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tl-sm border border-amber-900/15 dark:border-amber-200/15 bg-white/60 dark:bg-[#17130E]/65 backdrop-blur-2xl px-4 py-3 text-stone-800 dark:text-stone-100">
                      {streamingText ? (
                        <SafeMessageContent content={streamingText} />
                      ) : (
                        <div className="flex items-center gap-2.5 text-sm text-stone-500 dark:text-stone-400">
                          <span className="flex gap-1" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce" />
                            <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-bounce [animation-delay:120ms]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-bounce [animation-delay:240ms]" />
                          </span>
                          <span>{streamingStatus || 'DriveNest Assistant is typing…'}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Scroll to Latest Button */}
          <AnimatePresence>
            {showScrollBottom && (
              <motion.button
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                type="button"
                onClick={() => scrollToBottom(true)}
                aria-label="Scroll to latest message"
                className="fixed bottom-28 right-8 z-20 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-amber-900/15 dark:border-amber-200/20 bg-white/80 dark:bg-[#16120D]/85 backdrop-blur-xl shadow-lg text-xs font-medium text-stone-800 dark:text-amber-100 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5 text-amber-500" />
                Latest
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Composer */}
        <div className="px-4 sm:px-6 pb-4 pt-2 border-t border-amber-900/10 dark:border-amber-200/10 bg-white/50 dark:bg-[#120F0B]/50 backdrop-blur-2xl">
          <div className="max-w-4xl mx-auto">
            {/* Attached damage photos preview */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2.5">
                {attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="relative group rounded-xl overflow-hidden border border-amber-900/15 dark:border-amber-200/20"
                  >
                    <img src={att.dataUrl} alt={att.name} className="h-14 w-14 object-cover" />
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${att.name}`}
                      className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/80 text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessageText();
              }}
              className="flex items-end gap-2 rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/65 dark:bg-black/35 backdrop-blur-xl px-3 py-2 shadow-sm focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20 transition-all"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                aria-label="Upload damage or document photo"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach photo for damage report"
                title="Attach damage photo"
                className="p-2 rounded-xl text-stone-500 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-500/10 transition-colors shrink-0 cursor-pointer"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-label={isRecording ? 'Stop voice input' : 'Start voice input'}
                title={isRecording ? 'Stop listening' : 'Voice input'}
                className={`p-2 rounded-xl transition-colors shrink-0 cursor-pointer ${
                  isRecording
                    ? 'text-rose-500 bg-rose-500/10'
                    : 'text-stone-500 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-500/10'
                }`}
              >
                {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                aria-label="Message DriveNest Assistant"
                placeholder="Ask about cars or bookings…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessageText();
                  }
                }}
                className="flex-1 min-h-[40px] max-h-36 bg-transparent py-2.5 leading-snug text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 outline-none resize-none overflow-y-auto"
              />

              <button
                type="submit"
                disabled={isStreaming || (!input.trim() && attachments.length === 0)}
                aria-label="Send message"
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 disabled:opacity-40 text-stone-950 transition-all shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {bookingCar && (
        <BookingModal
          car={bookingCar}
          onClose={() => setBookingCar(null)}
          onBooked={handleBookedCar}
        />
      )}
    </div>
  );
}
