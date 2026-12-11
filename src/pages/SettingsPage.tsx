import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, Ban, KeyRound, Moon, Save, Sun } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import {
  ComfortPrefsForm,
  type ComfortPrefsDraft,
} from '../components/profile/ComfortPrefsForm';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchClubs,
  fetchMyBlocks,
  requestOrganizerVerificationRpc,
  saveMyComfortPrefs,
  unblockUserRpc,
  updatePassword,
} from '../services/kbyouApi';
import type {
  ActivityCategory,
  BlockRow,
  Club,
  GroupSize,
  JoinMode,
  Profile,
} from '../types/kbyou';
import { tr, translateFaculty } from '../utils/i18n';

export function SettingsPage() {
  const { user, comfortPrefs, organizer, refreshAccount, isPasswordRecovery, clearPasswordRecovery } = useAuth();
  const { theme, toggleTheme, lang, setLang } = useTheme();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const showRecoveryNotice = isPasswordRecovery || searchParams.get('recovery') === '1';

  const [prefsDraft, setPrefsDraft] = useState<ComfortPrefsDraft>({
    interests: (comfortPrefs?.interests as ActivityCategory[]) ?? [],
    group_sizes: (comfortPrefs?.group_sizes as GroupSize[]) ?? ['small'],
    languages: comfortPrefs?.languages?.length ? comfortPrefs.languages : ['en'],
    slots: comfortPrefs?.slots ?? [],
    beginner_friendly_only: comfortPrefs?.beginner_friendly_only ?? false,
    join_mode: (comfortPrefs?.join_mode as JoinMode) ?? 'open_to_buddy',
  });

  const [blocks, setBlocks] = useState<
    Array<BlockRow & { blocked_profile: Pick<Profile, 'id' | 'display_name' | 'faculty'> | null }>
  >([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [orgName, setOrgName] = useState(organizer?.organization_name ?? '');
  const [orgClubId, setOrgClubId] = useState(organizer?.club_id ?? '');
  const [orgNotes, setOrgNotes] = useState(organizer?.notes ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const loadExtras = useCallback(async () => {
    if (!user) return;
    try {
      const [blockList, clubList] = await Promise.all([
        fetchMyBlocks(user.id),
        fetchClubs(),
      ]);
      setBlocks(blockList);
      setClubs(clubList);
    } catch {
      // Non-blocking secondary data
    }
  }, [user]);

  useEffect(() => {
    void loadExtras();
  }, [loadExtras]);

  useEffect(() => {
    if (comfortPrefs) {
      setPrefsDraft({
        interests: comfortPrefs.interests as ActivityCategory[],
        group_sizes: comfortPrefs.group_sizes as GroupSize[],
        languages: comfortPrefs.languages,
        slots: comfortPrefs.slots,
        beginner_friendly_only: comfortPrefs.beginner_friendly_only,
        join_mode: comfortPrefs.join_mode as JoinMode,
      });
    }
  }, [comfortPrefs]);

  if (!user) return null;

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      await saveMyComfortPrefs(user.id, prefsDraft);
      await refreshAccount();
      showToast(
        lang === 'th' ? 'บันทึกความชอบส่วนตัวเรียบร้อย!' : 'Private comfort preferences saved!',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save preferences', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyOrganizer = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await requestOrganizerVerificationRpc({
        organizationName: orgName,
        clubId: orgClubId || null,
        notes: orgNotes,
      });
      await refreshAccount();
      showToast(
        lang === 'th'
          ? 'ส่งคำขอยืนยันผู้จัดกิจกรรมไปยังผู้ดูแลระบบแล้ว'
          : 'Organizer verification request submitted to KBU administrators.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Request failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (blockedId: string) => {
    try {
      await unblockUserRpc(blockedId);
      setBlocks((prev) => prev.filter((b) => b.blocked_id !== blockedId));
      showToast(lang === 'th' ? 'ปลดบล็อกผู้ใช้แล้ว' : 'User unblocked.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not unblock user', 'error');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast(
        lang === 'th'
          ? 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'
          : 'Password must be at least 6 characters.',
        'error'
      );
      return;
    }
    setSaving(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      clearPasswordRecovery();
      if (searchParams.get('recovery') === '1') {
        const next = new URLSearchParams(searchParams);
        next.delete('recovery');
        setSearchParams(next, { replace: true });
      }
      showToast(
        lang === 'th' ? 'อัปเดตรหัสผ่านเรียบร้อยแล้ว!' : 'Password updated successfully!',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update password', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold">
            {tr('settingsTitle', lang)}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {tr('settingsSubtitle', lang)}
          </p>
        </div>

        {/* PRIVATE COMFORT PREFERENCES */}
        <section className="kb-card space-y-5 p-6">
          <ComfortPrefsForm value={prefsDraft} onChange={setPrefsDraft} />
          <div className="flex justify-end border-t border-slate-900/8 pt-4 dark:border-slate-800">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSavePrefs()}
              className="kb-primary-btn inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {tr('savePrefsBtn', lang)}
            </button>
          </div>
        </section>

        {/* APPEARANCE & LANGUAGE */}
        <section className="grid gap-4 rounded-3xl border border-[#E5E2F0] bg-white p-6 shadow-xs sm:grid-cols-2 dark:border-[#2A2542] dark:bg-[#171429]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold">{tr('themeModeLabel', lang)}</div>
              <div className="text-xs text-slate-500">
                {lang === 'th' ? 'สลับระหว่างโหมดสว่างและมืด' : 'Switch between light and dark canvas'}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E2F0] px-4 py-2 text-xs font-bold dark:border-[#2C2746]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {theme === 'dark'
                ? lang === 'th'
                  ? 'โหมดมืด'
                  : 'Dark Mode'
                : lang === 'th'
                  ? 'โหมดสว่าง'
                  : 'Light Mode'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold">{tr('interfaceLangLabel', lang)}</div>
              <div className="text-xs text-slate-500">
                {lang === 'th' ? 'ภาษาแสดงผลของแอปพลิเคชัน' : 'English / ภาษาไทย labels'}
              </div>
            </div>
            <div className="inline-flex rounded-xl border border-[#E5E2F0] p-0.5 dark:border-[#2C2746]">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  lang === 'en' ? 'bg-[#0F172A] text-white dark:bg-white dark:text-[#0F172A]' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('th')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  lang === 'th' ? 'bg-[#FF5A45] text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                TH
              </button>
            </div>
          </div>
        </section>

        {/* ORGANIZER VERIFICATION APPLICATION */}
        <section className="space-y-4 rounded-3xl border border-[#E5E2F0] bg-white p-6 shadow-xs dark:border-[#2A2542] dark:bg-[#171429]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-bold">
                {lang === 'th'
                  ? 'ขอสถานะผู้จัดกิจกรรมชมรมที่ยืนยันแล้ว'
                  : 'Verified Club Organizer Application'}
              </h2>
            </div>
            {organizer && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                  organizer.verification_status === 'verified'
                    ? 'bg-emerald-100 text-emerald-800'
                    : organizer.verification_status === 'pending'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-rose-100 text-rose-800'
                }`}
              >
                {lang === 'th' ? 'สถานะ' : 'Status'}: {organizer.verification_status}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {lang === 'th'
              ? 'หัวหน้าชมรมและอาจารย์ผู้ประสานงานสามารถส่งคำขอยืนยันสถานะผู้จัดได้ โดยผู้ดูแลระบบ KBU จะเป็นผู้ตรวจสอบและอนุมัติ'
              : 'Student club leads and faculty coordinators can request verified organizer status. Only KBU administrators can approve verification.'}
          </p>

          {organizer?.verification_status !== 'verified' && (
            <form onSubmit={handleApplyOrganizer} className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder={
                  lang === 'th'
                    ? 'ชื่อชมรมหรือหน่วยงาน (เช่น ชมรมหมากรุก KBU)'
                    : 'Club or organization name (e.g., KBU Chess Club)'
                }
                className="rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
              />
              <select
                value={orgClubId}
                onChange={(e) => setOrgClubId(e.target.value)}
                className="rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
              >
                <option value="">
                  {lang === 'th' ? 'กลุ่มอิสระ / ชมรมอื่นๆ ในมอ' : 'Independent / Other Campus Group'}
                </option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={orgNotes}
                onChange={(e) => setOrgNotes(e.target.value)}
                placeholder={
                  lang === 'th'
                    ? 'หมายเหตุเพิ่มเติมถึงผู้ดูแลระบบ (ไม่บังคับ)'
                    : 'Brief note for administrators (optional)'
                }
                className="sm:col-span-2 rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#2563EB] px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {organizer
                    ? lang === 'th'
                      ? 'อัปเดตคำขอยืนยันตัวตน'
                      : 'Update Verification Request'
                    : lang === 'th'
                      ? 'ส่งคำขอยืนยันผู้จัด'
                      : 'Request Organizer Verification'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* BLOCKED USERS */}
        <section className="space-y-3 rounded-3xl border border-[#E5E2F0] bg-white p-6 shadow-xs dark:border-[#2A2542] dark:bg-[#171429]">
          <div className="flex items-center gap-2">
            <Ban className="h-5 w-5 text-[#FF6B6B]" />
            <h2 className="font-display text-lg font-bold">
              {lang === 'th' ? 'ผู้ใช้ที่ถูกบล็อก' : 'Blocked Users'} ({blocks.length})
            </h2>
          </div>
          {blocks.length === 0 ? (
            <p className="text-xs text-slate-500">
              {lang === 'th'
                ? 'คุณยังไม่ได้บล็อกบัญชีใดๆ ระบบจะตัดผู้ใช้ที่ถูกบล็อกออกจากการจับคู่บัดดี้อัตโนมัติ'
                : 'You have not blocked any accounts. Blocked users are automatically excluded from buddy matching.'}
            </p>
          ) : (
            <div className="space-y-2">
              {blocks.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-2xl border border-[#E5E2F0] px-4 py-3 dark:border-[#2C2746]"
                >
                  <div>
                    <div className="text-sm font-bold">
                      {b.blocked_profile?.display_name ?? 'Blocked User'}
                    </div>
                    <div className="text-xs text-slate-500">
                      {b.blocked_profile?.faculty
                        ? translateFaculty(b.blocked_profile.faculty, lang)
                        : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleUnblock(b.blocked_id)}
                    className="rounded-xl border border-[#E5E2F0] px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-[#2C2746]"
                  >
                    {lang === 'th' ? 'ปลดบล็อก' : 'Unblock'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* PASSWORD UPDATE */}
        <section className="space-y-3 rounded-3xl border border-[#E5E2F0] bg-white p-6 shadow-xs dark:border-[#2A2542] dark:bg-[#171429]">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#7C3AED]" />
            <h2 className="font-display text-lg font-bold">
              {lang === 'th' ? 'ความปลอดภัยของบัญชี' : 'Account Security'}
            </h2>
          </div>
          {showRecoveryNotice && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              {lang === 'th'
                ? 'ยืนยันการกู้คืนรหัสผ่านแล้ว กรุณากรอกรหัสผ่านใหม่ของคุณด้านล่าง'
                : 'Recovery link verified — enter your new password below to finish resetting your account.'}
            </div>
          )}
          <form onSubmit={handleChangePassword} className="flex flex-wrap gap-3">
            <input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={
                lang === 'th' ? 'รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)' : 'New password (min 6 characters)'
              }
              className="min-w-60 flex-1 rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2 text-sm dark:border-[#2C2746] dark:bg-[#100D1E]"
            />
            <button
              type="submit"
              disabled={saving || !newPassword}
              className="rounded-xl bg-[#7C3AED] px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {lang === 'th' ? 'เปลี่ยนรหัสผ่าน' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
