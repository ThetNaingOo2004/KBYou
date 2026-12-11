import { CATEGORY_MAP, type ActivityCategory, type GroupSize, type UiLang } from '../types/kbyou';

export function formatActivityDate(iso: string, lang: UiLang = 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTime(iso: string, lang: UiLang = 'en'): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return lang === 'th' ? 'เมื่อสักครู่' : 'Just now';
  if (mins < 60) return lang === 'th' ? `${mins} นาทีที่แล้ว` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return lang === 'th' ? `${hrs} ชั่วโมงที่แล้ว` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return lang === 'th' ? `${days} วันที่แล้ว` : `${days}d ago`;
}

export function formatLanguageCode(code: string, lang: UiLang = 'en'): string {
  const mapEn: Record<string, string> = {
    en: 'English',
    th: 'Thai',
    zh: 'Chinese',
    ja: 'Japanese',
    ko: 'Korean',
    my: 'Myanmar',
  };
  const mapTh: Record<string, string> = {
    en: 'อังกฤษ',
    th: 'ไทย',
    zh: 'จีน',
    ja: 'ญี่ปุ่น',
    ko: 'เกาหลี',
    my: 'เมียนมา',
  };
  const dict = lang === 'th' ? mapTh : mapEn;
  return dict[code] ?? code.toUpperCase();
}

export function formatGroupSize(size: GroupSize | string, lang: UiLang = 'en'): string {
  const mapEn: Record<string, string> = {
    pair: 'Pair (2–4)',
    small: 'Small (5–12)',
    medium: 'Medium (13–24)',
    large: 'Large (25+)',
  };
  const mapTh: Record<string, string> = {
    pair: 'คู่ / เล็กมาก (2–4)',
    small: 'กลุ่มเล็ก (5–12)',
    medium: 'กลุ่มกลาง (13–24)',
    large: 'กลุ่มใหญ่ (25+)',
  };
  const dict = lang === 'th' ? mapTh : mapEn;
  return dict[size] ?? size;
}

export function classifyAvailabilitySlot(iso: string): string {
  const d = new Date(iso);
  const bangkokStr = d.toLocaleString('en-US', { timeZone: 'Asia/Bangkok', hour12: false });
  const local = new Date(bangkokStr);
  const day = local.getDay();
  const hour = local.getHours();
  const isWeekend = day === 0 || day === 6;
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  return `${isWeekend ? 'weekend' : 'weekday'}_${part}`;
}

export function getCoverFallback(category: string): string {
  const cat = CATEGORY_MAP[category as ActivityCategory];
  return cat?.coverFallback ?? '/covers/book-tea.jpg';
}

export function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return 'KB';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export function toDateTimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}
