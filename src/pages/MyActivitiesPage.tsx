import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarCheck,
  Edit3,
  Lock,
  MessageCircle,
  Plus,
} from 'lucide-react';
import { ActivityCard } from '../components/activities/ActivityCard';
import { ActivityGroupChat } from '../components/activities/ActivityGroupChat';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { ActivityCardSkeleton } from '../components/ui/LoadingSkeleton';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { fetchMyActivities, leaveActivityRpc } from '../services/kbyouApi';
import type { ActivityWithHost, Participation } from '../types/kbyou';
import { getLocalizedActivityTitle, tr } from '../utils/i18n';

export function MyActivitiesPage() {
  const { user } = useAuth();
  const { lang } = useTheme();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'joined' | 'hosted' | 'chat'>('joined');
  const [loading, setLoading] = useState(true);
  const [busyLeave, setBusyLeave] = useState(false);
  const [joined, setJoined] = useState<
    Array<{ participation: Participation; activity: ActivityWithHost }>
  >([]);
  const [hosted, setHosted] = useState<ActivityWithHost[]>([]);
  const [selectedChatActivityId, setSelectedChatActivityId] = useState<string | null>(null);
  const [leaveTarget, setLeaveTarget] = useState<ActivityWithHost | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchMyActivities(user.id);
      setJoined(data.joined);
      setHosted(data.hosted);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load activities', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const joinedIdSet = useMemo(
    () => new Set(joined.map((item) => item.activity.id)),
    [joined]
  );

  const chatActivities = useMemo(
    () => joined.map((item) => item.activity),
    [joined]
  );

  useEffect(() => {
    if (chatActivities.length > 0 && (!selectedChatActivityId || !chatActivities.some((a) => a.id === selectedChatActivityId))) {
      setSelectedChatActivityId(chatActivities[0].id);
    }
  }, [chatActivities, selectedChatActivityId]);

  const activeChatActivity = useMemo(
    () => chatActivities.find((a) => a.id === selectedChatActivityId) ?? null,
    [chatActivities, selectedChatActivityId]
  );

  const handleConfirmLeave = async () => {
    if (!leaveTarget) return;
    setBusyLeave(true);
    try {
      await leaveActivityRpc(leaveTarget.id);
      setLeaveTarget(null);
      showToast(
        lang === 'th'
          ? 'ออกจากกิจกรรมและปรับปรุงสถานะบัดดี้เรียบร้อยแล้ว'
          : 'Left activity and cleaned up buddy status.',
        'info'
      );
      await reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not leave activity', 'error');
    } finally {
      setBusyLeave(false);
    }
  };

  const openGroupChat = (activityId: string) => {
    setSelectedChatActivityId(activityId);
    setTab('chat');
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold">
              {tr('myActivitiesTitle', lang)}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {tr('myActivitiesSubtitle', lang)}
            </p>
          </div>
          <Link
            to="/activities/new"
            className="kb-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
          >
            <Plus className="h-4 w-4" />
            <span>{tr('createActivity', lang)}</span>
          </Link>
        </div>

        <div className="kb-card no-scrollbar inline-flex max-w-full overflow-x-auto p-1">
          <button
            type="button"
            onClick={() => setTab('joined')}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === 'joined'
                ? 'bg-[#0F172A] text-white dark:bg-white dark:text-[#0F172A]'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tr('tabJoined', lang)} ({joined.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('hosted')}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === 'hosted'
                ? 'bg-[#0F172A] text-white dark:bg-white dark:text-[#0F172A]'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tr('tabHosted', lang)} ({hosted.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === 'chat'
                ? 'bg-[#FF5A45] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            {tr('tabGroupChat', lang)} ({chatActivities.length})
          </button>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <ActivityCardSkeleton />
            <ActivityCardSkeleton />
          </div>
        ) : tab === 'joined' ? (
          joined.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="h-6 w-6" />}
              title={
                lang === 'th'
                  ? 'คุณยังไม่ได้เข้าร่วมกิจกรรมใดๆ'
                  : 'You haven’t joined any activities yet'
              }
              description={
                lang === 'th'
                  ? 'สำรวจกิจกรรมกีฬา เกม แลกเปลี่ยนภาษา และเวิร์กชอปใน KBU เพื่อลงทะเบียน'
                  : 'Explore campus sports, gaming, language exchange, and workshops to join.'
              }
              action={
                <Link
                  to="/explore"
                  className="rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white"
                >
                  {lang === 'th' ? 'สำรวจกิจกรรม' : 'Explore Activities'}
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {joined.map(({ participation, activity }) => (
                <div key={participation.id} className="flex flex-col gap-2">
                  <ActivityCard
                    activity={activity}
                    joined
                    isHost={activity.host_id === user?.id}
                  />
                  <div className="flex items-center justify-between gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => openGroupChat(activity.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF1EE] px-3 py-1.5 text-xs font-bold text-[#FF5A45] hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {tr('groupChatBtn', lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeaveTarget(activity)}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      {tr('leave', lang)}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : tab === 'hosted' ? (
          hosted.length === 0 ? (
            <EmptyState
              icon={<Plus className="h-6 w-6" />}
              title={
                lang === 'th'
                  ? 'คุณยังไม่ได้จัดกิจกรรมใดๆ'
                  : 'You aren’t hosting any activities yet'
              }
              description={
                lang === 'th'
                  ? 'สร้างกิจกรรมกลุ่มเล็กๆ ติวหนังสือ หรืองานอดิเรกเพื่อชวนเพื่อนใน KBU มาร่วมกัน'
                  : 'Create a campus meetup, study jam, or hobby session and invite KBU peers.'
              }
              action={
                <Link
                  to="/activities/new"
                  className="rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white"
                >
                  {lang === 'th' ? 'สร้างกิจกรรมแรกของคุณ' : 'Host Your First Activity'}
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {hosted.map((activity) => (
                <div key={activity.id} className="flex flex-col gap-2">
                  <ActivityCard activity={activity} isHost />
                  <div className="flex items-center justify-between gap-2 px-1">
                    {joinedIdSet.has(activity.id) ? (
                      <button
                        type="button"
                        onClick={() => openGroupChat(activity.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF1EE] px-3 py-1.5 text-xs font-bold text-[#FF5A45] hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {tr('groupChatBtn', lang)}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500 dark:bg-[#1E1A33] dark:text-slate-400">
                        <Lock className="h-3.5 w-3.5" />
                        {tr('joinToChatBadge', lang)}
                      </span>
                    )}
                    <Link
                      to={`/activities/${activity.id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2F0] bg-white px-3 py-1.5 text-xs font-bold hover:border-[#7C3AED] dark:border-[#2C2746] dark:bg-[#171429]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {tr('edit', lang)}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : chatActivities.length === 0 ? (
          <EmptyState
            icon={<MessageCircle className="h-6 w-6" />}
            title={tr('noJoinedChatsTitle', lang)}
            description={tr('noJoinedChatsDesc', lang)}
            action={
              <Link
                to="/explore"
                className="rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-white"
              >
                {lang === 'th' ? 'สำรวจกิจกรรม' : 'Explore Activities'}
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start">
            {/* Activity Chat Channels */}
            <div className="kb-card space-y-2 p-3">
              <div className="px-2 py-1 text-xs font-bold tracking-wider text-slate-500 uppercase">
                {tr('selectActivityChat', lang)}
              </div>
              {chatActivities.map((act) => {
                const active = act.id === activeChatActivity?.id;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => setSelectedChatActivityId(act.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                      active
                        ? 'kb-primary-btn'
                        : 'text-[#0F172A] hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <MessageCircle
                      className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#FF5A45]'}`}
                    />
                    <span className="line-clamp-2">
                      {getLocalizedActivityTitle(act, lang)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Group Chat Panel */}
            {activeChatActivity && (
              <ActivityGroupChat
                key={activeChatActivity.id}
                activityId={activeChatActivity.id}
                activityTitle={getLocalizedActivityTitle(activeChatActivity, lang)}
                isRegistered={joinedIdSet.has(activeChatActivity.id)}
              />
            )}
          </div>
        )}
      </div>

      {/* LEAVE CONFIRMATION MODAL */}
      <Modal
        open={Boolean(leaveTarget)}
        onClose={() => setLeaveTarget(null)}
        title={tr('leaveConfirmTitle', lang)}
        subtitle={leaveTarget ? getLocalizedActivityTitle(leaveTarget, lang) : ''}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-xs leading-relaxed text-rose-950 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <p>{tr('leaveConfirmDesc', lang)}</p>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setLeaveTarget(null)}
              className="rounded-xl border border-[#E5E2F0] px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-[#2C2746]"
            >
              {tr('stayJoinedBtn', lang)}
            </button>
            <button
              type="button"
              disabled={busyLeave}
              onClick={() => void handleConfirmLeave()}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {busyLeave ? tr('leavingBtn', lang) : tr('confirmLeaveBtn', lang)}
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
