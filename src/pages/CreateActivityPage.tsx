import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Sparkles } from 'lucide-react';
import {
  ActivityForm,
  type ActivityFormValues,
} from '../components/activities/ActivityForm';
import { AppShell } from '../components/layout/AppShell';
import { PageLoadingScreen } from '../components/ui/LoadingSkeleton';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  createActivityRpc,
  fetchActivityDetail,
  fetchClubs,
  fetchMyActivities,
  updateActivityRpc,
} from '../services/kbyouApi';
import type { ActivityCategory, Club, GroupSize } from '../types/kbyou';
import { toDateTimeLocalValue } from '../utils/format';

export function CreateActivityPage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user, profile, isVerifiedOrganizer, isModerator } = useAuth();
  const { lang } = useTheme();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [minCapacity, setMinCapacity] = useState(2);
  const [initialValues, setInitialValues] = useState<Partial<ActivityFormValues>>();
  const [unauthorized, setUnauthorized] = useState(false);

  const maxLimit = isVerifiedOrganizer ? 15 : 3;

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function init() {
      setLoading(true);
      try {
        const [clubList, myActs] = await Promise.all([
          fetchClubs(),
          fetchMyActivities(user!.id),
        ]);
        if (!active) return;

        setClubs(clubList);
        const activeHosted = myActs.hosted.filter(
          (a) => a.status === 'published' && new Date(a.starts_at).getTime() > Date.now()
        );
        setUpcomingCount(activeHosted.length);

        if (id) {
          const detail = await fetchActivityDetail(id, user!.id);
          if (!active) return;
          if (!detail) {
            setUnauthorized(true);
          } else {
            const act = detail.activity;
            if (act.host_id !== user!.id && !isModerator) {
              setUnauthorized(true);
            } else {
              setMinCapacity(Math.max(2, act.joined_count));
              setInitialValues({
                title: act.title,
                titleTh: act.title_th,
                descriptionEn: act.description_en,
                descriptionTh: act.description_th,
                category: act.category as ActivityCategory,
                coverImageUrl: act.cover_image_url ?? '',
                startsAtLocal: toDateTimeLocalValue(new Date(act.starts_at)),
                location: act.location,
                languages: act.languages,
                groupSize: act.group_size as GroupSize,
                capacity: act.capacity,
                beginnerFriendly: act.beginner_friendly,
                origin: act.origin === 'verified_club' ? 'verified_club' : 'community',
                clubId: act.club_id ?? '',
              });
            }
          }
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load form', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [id, user, isModerator, showToast]);

  const handleSubmit = async (values: ActivityFormValues) => {
    setSubmitting(true);
    try {
      const startsAtIso = new Date(values.startsAtLocal).toISOString();
      if (isEdit && id) {
        const updated = await updateActivityRpc({
          activityId: id,
          title: values.title,
          titleTh: values.titleTh,
          descriptionEn: values.descriptionEn,
          descriptionTh: values.descriptionTh,
          category: values.category,
          coverImageUrl: values.coverImageUrl,
          startsAt: startsAtIso,
          location: values.location,
          languages: values.languages,
          groupSize: values.groupSize,
          capacity: values.capacity,
          beginnerFriendly: values.beginnerFriendly,
        });
        showToast(lang === 'th' ? 'อัปเดตกิจกรรมแล้ว!' : 'Activity updated!', 'success');
        navigate(`/activities/${updated.id}`);
      } else {
        const created = await createActivityRpc({
          title: values.title,
          titleTh: values.titleTh,
          descriptionEn: values.descriptionEn,
          descriptionTh: values.descriptionTh,
          category: values.category,
          coverImageUrl: values.coverImageUrl,
          startsAt: startsAtIso,
          location: values.location,
          languages: values.languages,
          groupSize: values.groupSize,
          capacity: values.capacity,
          beginnerFriendly: values.beginnerFriendly,
          clubId: values.origin === 'verified_club' ? values.clubId || null : null,
          origin: values.origin,
        });
        showToast(
          lang === 'th' ? 'เผยแพร่กิจกรรมลงบน KBYOU แล้ว!' : 'Activity published to KBYOU!',
          'success'
        );
        navigate(`/activities/${created.id}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <PageLoadingScreen
          label={lang === 'th' ? 'กำลังเตรียมหน้าสร้างกิจกรรม...' : 'Preparing activity publisher...'}
        />
      </AppShell>
    );
  }

  if (unauthorized) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl rounded-3xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900 dark:bg-[#171429]">
          <AlertTriangle className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-3 font-display text-xl font-bold">
            {lang === 'th' ? 'ไม่มีสิทธิ์เข้าถึง' : 'Not Authorized'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {lang === 'th'
              ? 'คุณสามารถแก้ไขได้เฉพาะกิจกรรมที่คุณเป็นผู้จัดเท่านั้น'
              : 'You can only edit activities that you host.'}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold">
              {isEdit
                ? lang === 'th'
                  ? 'แก้ไขกิจกรรม'
                  : 'Edit Activity'
                : lang === 'th'
                  ? 'สร้างและเผยแพร่กิจกรรม'
                  : 'Create & Publish Activity'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isEdit
                ? lang === 'th'
                  ? 'อัปเดตรายละเอียดกิจกรรม ผู้ที่ลงทะเบียนจะได้รับการแจ้งเตือนอัตโนมัติ'
                  : 'Update event details; registered participants will receive an update notification.'
                : lang === 'th'
                  ? 'ชวนนักศึกษา อาจารย์ และบุคลากร KBU มาร่วมกิจกรรมที่ชอบด้วยกัน'
                  : 'Invite KBU students, teachers, and staff to connect over shared interests.'}
            </p>
          </div>

          {!isEdit && (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[#E5E2F0] bg-white px-4 py-2 text-xs font-bold dark:border-[#2A2542] dark:bg-[#171429]">
              <Sparkles className="h-4 w-4 text-[#7C3AED]" />
              <span>
                {lang === 'th' ? 'โควตากิจกรรมที่เปิดรับ' : 'Active Upcoming Quota'}:{' '}
                {upcomingCount} / {maxLimit}
              </span>
            </div>
          )}
        </div>

        {profile?.is_restricted && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
            {lang === 'th'
              ? 'บัญชีของคุณถูกจำกัดสิทธิ์ชั่วคราว จึงไม่สามารถเผยแพร่กิจกรรมใหม่ได้'
              : 'Your account currently has a community restriction and cannot publish new activities.'}
          </div>
        )}

        <div className="rounded-3xl border border-[#E5E2F0] bg-white p-6 shadow-xs sm:p-8 dark:border-[#2A2542] dark:bg-[#171429]">
          <ActivityForm
            initialValues={initialValues}
            clubs={clubs}
            isEdit={isEdit}
            minCapacity={minCapacity}
            submitting={submitting}
            onSubmit={handleSubmit}
            onCancel={() => navigate(-1)}
          />
        </div>
      </div>
    </AppShell>
  );
}
