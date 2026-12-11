import type {
  ActivityCategory,
  ActivityWithHost,
  ComfortPrefs,
  GroupSize,
  RankedActivity,
  UiLang,
} from '../types/kbyou';
import { classifyAvailabilitySlot, formatLanguageCode } from '../utils/format';

/**
 * Pure client-side compatibility scorer combining private user comfort preferences
 * with public activity attributes (zero external AI calls required).
 */
export function scoreActivityForUser(
  activity: ActivityWithHost,
  prefs: ComfortPrefs | null,
  lang: UiLang = 'en'
): RankedActivity {
  if (!prefs) {
    let base = activity.is_featured ? 75 : 62;
    if (activity.beginner_friendly) base += 8;
    return {
      activity,
      score: Math.min(99, base),
      reasons: activity.beginner_friendly
        ? [lang === 'th' ? 'เหมาะสำหรับมือใหม่' : 'Beginner-friendly welcome']
        : [lang === 'th' ? 'กิจกรรมเปิดกว้างใน KBU' : 'Open KBU activity'],
    };
  }

  let score = 0;
  const reasons: string[] = [];

  // 1. Shared interests (35 pts)
  const category = activity.category as ActivityCategory;
  if (prefs.interests.includes(category)) {
    score += 35;
    reasons.push(lang === 'th' ? 'ตรงกับความสนใจของคุณ' : 'Matches your interests');
  } else if (prefs.interests.length === 0) {
    score += 18;
  }

  // 2. Preferred languages (25 pts)
  const sharedLangs = activity.languages.filter((l) => prefs.languages.includes(l));
  if (sharedLangs.length > 0) {
    score += Math.min(25, 18 + sharedLangs.length * 4);
    const langLabels = sharedLangs.map((code) => formatLanguageCode(code, lang)).join(', ');
    reasons.push(lang === 'th' ? `ภาษา: ${langLabels}` : `Language: ${langLabels}`);
  }

  // 3. Preferred group size (15 pts)
  const size = activity.group_size as GroupSize;
  if (prefs.group_sizes.includes(size)) {
    score += 15;
    reasons.push(lang === 'th' ? 'ขนาดกลุ่มที่สบายใจ' : 'Comfort group size');
  } else if (prefs.group_sizes.length === 0) {
    score += 8;
  }

  // 4. Availability slot match (15 pts)
  const slot = classifyAvailabilitySlot(activity.starts_at);
  if (prefs.slots.includes(slot)) {
    score += 15;
    reasons.push(lang === 'th' ? 'ตรงกับเวลาว่างของคุณ' : 'Fits your availability');
  } else if (prefs.slots.length === 0) {
    score += 8;
  }

  // 5. Beginner-friendly preference (10 pts)
  if (prefs.beginner_friendly_only) {
    if (activity.beginner_friendly) {
      score += 10;
      reasons.push(lang === 'th' ? 'เหมาะสำหรับมือใหม่' : 'Beginner-friendly');
    } else {
      score = Math.max(10, score - 18);
    }
  } else if (activity.beginner_friendly) {
    score += 6;
  }

  const spotsLeft = Math.max(0, activity.capacity - activity.joined_count);
  if (spotsLeft === 0) {
    score = Math.max(5, score - 12);
  } else if (activity.origin === 'verified_club') {
    score += 4;
  }

  return {
    activity,
    score: Math.min(100, Math.max(5, Math.round(score))),
    reasons: reasons.slice(0, 3),
  };
}

export function rankActivities(
  activities: ActivityWithHost[],
  prefs: ComfortPrefs | null,
  lang: UiLang = 'en'
): RankedActivity[] {
  return activities
    .map((activity) => scoreActivityForUser(activity, prefs, lang))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(a.activity.starts_at).getTime() - new Date(b.activity.starts_at).getTime();
    });
}
