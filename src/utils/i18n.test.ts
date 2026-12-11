import { describe, expect, it } from 'vitest';
import {
  getLocalizedActivityDescription,
  getLocalizedActivityTitle,
  tr,
  translateAcademicYear,
  translateFaculty,
  translateJoinMode,
} from './i18n';

describe('Thai Localization Helpers', () => {
  it('translates KBU faculties and academic years to Thai', () => {
    expect(translateFaculty('Faculty of Science and Technology', 'th')).toBe(
      'คณะวิทยาศาสตร์และเทคโนโลยี'
    );
    expect(translateFaculty('Faculty of Business Administration', 'th')).toBe(
      'คณะบริหารธุรกิจ'
    );
    expect(translateAcademicYear('Year 2', 'th')).toBe('ชั้นปีที่ 2');
  });

  it('prioritizes Thai titles and captions when lang is th', () => {
    const act = {
      title: 'Friendly Badminton',
      title_th: 'แบดมินตันกระชับมิตร',
      description_en: 'English description',
      description_th: 'คำอธิบายภาษาไทย',
    };
    expect(getLocalizedActivityTitle(act, 'th')).toBe('แบดมินตันกระชับมิตร');
    expect(getLocalizedActivityDescription(act, 'th')).toBe('คำอธิบายภาษาไทย');
    expect(getLocalizedActivityTitle(act, 'en')).toBe('Friendly Badminton');
    expect(getLocalizedActivityDescription(act, 'en')).toBe('English description');
  });

  it('provides Thai button and popup labels', () => {
    expect(tr('aboutActivity', 'th')).toBe('เกี่ยวกับกิจกรรมนี้');
    expect(tr('joinActivityBtn', 'th')).toBe('เข้าร่วมกิจกรรม');
    expect(tr('leaveConfirmTitle', 'th')).toBe('ยืนยันการออกจากกิจกรรม?');
    expect(tr('joinBuddyPopupTitle', 'th')).toBe('ลงทะเบียนสำเร็จ! ต้องการเข้าร่วมกลุ่มบัดดี้ไหม?');
    expect(tr('openBuddyGroupBtn', 'th')).toBe('เปิดแชทกลุ่มบัดดี้');
    expect(tr('chatLockedNotice', 'th')).toBe(
      'ห้องแชทกลุ่มจะเปิดให้ใช้งานเฉพาะสมาชิกที่ลงทะเบียนเข้าร่วมกิจกรรมแล้วเท่านั้น'
    );
    expect(translateJoinMode('buddy_preferred', 'th')).toBe('อยากมีบัดดี้ไปด้วย');
  });
});
