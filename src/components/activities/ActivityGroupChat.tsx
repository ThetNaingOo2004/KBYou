import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Lock, MessageCircle, RefreshCw, Send, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import {
  fetchActivityMessages,
  sendActivityMessageRpc,
  type ActivityChatMessage,
} from '../../services/kbyouApi';
import { formatRelativeTime } from '../../utils/format';
import { tr, translateFaculty } from '../../utils/i18n';
import { ProfileAvatar } from '../profile/ProfileAvatar';

interface ActivityGroupChatProps {
  activityId: string;
  activityTitle: string;
  isRegistered: boolean;
  compact?: boolean;
}

export function ActivityGroupChat({
  activityId,
  activityTitle,
  isRegistered,
  compact = false,
}: ActivityGroupChatProps) {
  const { user } = useAuth();
  const { lang } = useTheme();
  const { showToast } = useToast();

  const [messages, setMessages] = useState<ActivityChatMessage[]>([]);
  const [loading, setLoading] = useState(isRegistered);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = useCallback(async () => {
    if (!isRegistered) {
      setMessages([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchActivityMessages(activityId);
      setMessages(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load chat', 'error');
    } finally {
      setLoading(false);
    }
  }, [activityId, isRegistered, showToast]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  if (!isRegistered) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#D8D3EC] bg-[#F7F6FB] p-6 text-center dark:border-[#2A2542] dark:bg-[#100D1E]">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-[#7C3AED] dark:bg-violet-950/60 dark:text-violet-300">
          <Lock className="h-5 w-5" />
        </div>
        <div className="text-sm font-bold">{tr('buddyGroupChatBtn', lang)}</div>
        <p className="max-w-sm text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {tr('chatLockedNotice', lang)}
        </p>
      </div>
    );
  }

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    setSending(true);
    try {
      await sendActivityMessageRpc(activityId, clean);
      setDraft('');
      await loadMessages();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-[20px] border border-slate-900/10 bg-[#F8FAFC] dark:border-slate-800 dark:bg-[#0F172A]">
      {/* CHAT HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/8 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#151E32]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold">
            <MessageCircle className="h-4 w-4 shrink-0 text-[#FF5A45]" />
            <span className="truncate">{activityTitle}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#5B6475] dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>{tr('chatPrivacyNote', lang)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/buddy"
            className="inline-flex items-center gap-1 rounded-xl bg-[#F1F5F9] px-2.5 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100"
          >
            <Users className="h-3.5 w-3.5 text-[#6366F1]" />
            <span>{tr('findBuddyBtn', lang)}</span>
          </Link>
          <button
            type="button"
            onClick={() => void loadMessages()}
            title={tr('refresh', lang)}
            className="rounded-xl border border-slate-900/10 bg-white p-1.5 text-slate-500 hover:text-[#FF5A45] dark:border-slate-700 dark:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* MESSAGE LIST */}
      <div
        className={`flex-1 space-y-3 overflow-y-auto p-4 ${
          compact ? 'max-h-72 min-h-52' : 'max-h-[420px] min-h-64'
        }`}
      >
        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            {lang === 'th' ? 'กำลังโหลดข้อความกลุ่ม...' : 'Loading group chat...'}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            {lang === 'th'
              ? 'ยังไม่มีข้อความในกลุ่มนี้ เริ่มทักทายเพื่อนร่วมกิจกรรมเลย!'
              : 'No messages yet. Say hi and coordinate where to meet!'}
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = user?.id === msg.sender_id;
            const senderName = msg.sender?.display_name ?? 'KBU Member';
            const facultyLabel = msg.sender?.faculty
              ? translateFaculty(msg.sender.faculty, lang)
              : '';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isMine ? 'flex-row-reverse text-right' : ''}`}
              >
                <ProfileAvatar
                  name={senderName}
                  avatarUrl={msg.sender?.avatar_url}
                  size="xs"
                />
                <div className={`max-w-[78%] space-y-1 ${isMine ? 'items-end' : ''}`}>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {senderName}
                    </span>
                    {facultyLabel && <span>· {facultyLabel}</span>}
                    <span>· {formatRelativeTime(msg.created_at, lang)}</span>
                  </div>
                  <div
                    className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-xs ${
                      isMine
                        ? 'bg-[#E0F2FE] text-[#0F172A] dark:bg-sky-900/70 dark:text-white'
                        : 'bg-[#F1F5F9] text-[#0F172A] dark:bg-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {msg.body}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* COMPOSER */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-slate-900/8 bg-white p-3 dark:border-slate-800 dark:bg-[#151E32]"
      >
        <input
          type="text"
          maxLength={1000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={tr('chatPlaceholder', lang)}
          className="min-w-0 flex-1 rounded-xl border border-slate-300/80 bg-[#F8FAFC] px-3.5 py-2 text-xs focus:border-[#6366F1] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="kb-primary-btn inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{tr('sendBtn', lang)}</span>
        </button>
      </form>
    </div>
  );
}
