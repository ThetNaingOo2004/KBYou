import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { BuddyMatchCard } from '../components/buddy/BuddyMatchCard';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { PageLoadingScreen } from '../components/ui/LoadingSkeleton';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchMyBuddyStatusRpc,
  requestBuddyRpc,
  respondMatchRpc,
  withdrawBuddyRpc,
} from '../services/kbyouApi';
import type { BuddyStatusItem } from '../types/kbyou';
import { tr } from '../utils/i18n';

export function BuddyPage() {
  const { user } = useAuth();
  const { lang } = useTheme();
  const { showToast } = useToast();

  const [items, setItems] = useState<BuddyStatusItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await fetchMyBuddyStatusRpc();
      setItems(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load buddy matches', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleRequestBuddy = async (activityId: string) => {
    setBusy(true);
    try {
      const next = await requestBuddyRpc(activityId);
      showToast(
        next?.ui_state === 'pending_my_response'
          ? lang === 'th'
            ? 'พบคู่บัดดี้ที่เข้ากันแล้ว! กดยอมรับเพื่อเปิดเผยชื่อ'
            : 'Compatible buddy found! Review and accept to reveal identities.'
          : lang === 'th'
            ? 'ส่งคำขอหาบัดดี้แล้ว! กำลังรอผู้เข้าร่วมที่เข้ากันได้'
            : 'Buddy request added! Waiting for compatible participants.',
        'success'
      );
      await reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to request buddy', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRespondMatch = async (matchId: string, accept: boolean) => {
    setBusy(true);
    try {
      const next = await respondMatchRpc(matchId, accept);
      showToast(
        accept
          ? next?.ui_state === 'confirmed'
            ? lang === 'th'
              ? 'จับคู่บัดดี้สำเร็จ! เปิดเผยโปรไฟล์และจุดนัดพบแล้ว'
              : 'Match confirmed! Identity and meeting hint unlocked.'
            : lang === 'th'
              ? 'ตอบรับแล้ว! กำลังรอคู่บัดดี้ของคุณยืนยัน'
              : 'Accepted! Waiting for your buddy to confirm.'
          : lang === 'th'
            ? 'ปฏิเสธการจับคู่แล้ว'
            : 'Match declined.',
        accept ? 'success' : 'info'
      );
      await reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to respond', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleWithdrawOrCancel = async (activityId: string) => {
    setBusy(true);
    try {
      await withdrawBuddyRpc(activityId);
      showToast(
        lang === 'th' ? 'อัปเดตสถานะคำขอบัดดี้แล้ว' : 'Buddy request / match updated.',
        'info'
      );
      await reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update buddy status', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold">
              {tr('findBuddyTitle', lang)}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {tr('findBuddySubtitle', lang)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2F0] bg-white px-3.5 py-2 text-xs font-bold hover:border-[#7C3AED] dark:border-[#2C2746] dark:bg-[#171429]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {tr('refreshStatus', lang)}
          </button>
        </div>

        <div className="flex items-start gap-3 rounded-[20px] border border-sky-200/80 bg-[#E0F2FE]/70 p-5 text-xs text-sky-950 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#6366F1]" />
          <div className="space-y-1">
            <div className="text-sm font-bold">{tr('howPrivacyWorks', lang)}</div>
            <p className="leading-relaxed opacity-90">{tr('howPrivacyWorksDesc', lang)}</p>
          </div>
        </div>

        {loading ? (
          <PageLoadingScreen
            label={
              lang === 'th'
                ? 'กำลังตรวจสอบสถานะบัดดี้ของคุณ...'
                : 'Checking your authorized buddy matches...'
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={
              lang === 'th'
                ? 'เข้าร่วมกิจกรรมก่อนเพื่อค้นหาบัดดี้'
                : 'Join an activity to find a buddy'
            }
            description={
              lang === 'th'
                ? 'เมื่อคุณลงทะเบียนเข้าร่วมกิจกรรมแล้ว กิจกรรมนั้นจะแสดงที่นี่เพื่อให้คุณส่งคำขอหาบัดดี้ได้'
                : 'Once you register for an upcoming campus activity, it appears here so you can request or accept a compatible buddy.'
            }
            action={
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-bold text-white"
              >
                <Compass className="h-4 w-4" />
                {lang === 'th' ? 'สำรวจกิจกรรม' : 'Explore Activities'}
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <BuddyMatchCard
                key={item.activity_id}
                item={item}
                busy={busy}
                onRequestBuddy={(aid) => void handleRequestBuddy(aid)}
                onRespondMatch={(mid, acc) => void handleRespondMatch(mid, acc)}
                onWithdrawOrCancel={(aid) => void handleWithdrawOrCancel(aid)}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
