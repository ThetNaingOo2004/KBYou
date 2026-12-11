import type { ActivityWithHost, JoinMode, MemberType, UiLang } from '../types/kbyou';

const FACULTY_TH_MAP: Record<string, string> = {
  'Faculty of Business Administration': 'คณะบริหารธุรกิจ',
  'Faculty of Communication Arts': 'คณะนิเทศศาสตร์',
  'Faculty of Law': 'คณะนิติศาสตร์',
  'Faculty of Science and Technology': 'คณะวิทยาศาสตร์และเทคโนโลยี',
  'Faculty of Psychology': 'คณะจิตวิทยา',
  'Faculty of Engineering': 'คณะวิศวกรรมศาสตร์',
  'Faculty of Architecture': 'คณะสถาปัตยกรรมศาสตร์',
  'Faculty of Liberal Arts': 'คณะศิลปศาสตร์',
  'Faculty of Sports Science': 'คณะวิทยาศาสตร์การกีฬา',
  'Faculty of Nursing': 'คณะพยาบาลศาสตร์',
  'Aviation Personnel Development Institute': 'สถาบันพัฒนาบุคลากรการบิน',
  'Office of International Affairs': 'สำนักวิเทศสัมพันธ์ (OIA)',
  'Student Affairs & Campus Staff': 'ฝ่ายกิจการนักศึกษาและบุคลากร',
};

const ACADEMIC_YEAR_TH_MAP: Record<string, string> = {
  'Year 1': 'ชั้นปีที่ 1',
  'Year 2': 'ชั้นปีที่ 2',
  'Year 3': 'ชั้นปีที่ 3',
  'Year 4': 'ชั้นปีที่ 4',
  'Graduate / Master / PhD': 'บัณฑิตศึกษา (ป.โท / ป.เอก)',
  'Exchange / International': 'นักศึกษาแลกเปลี่ยน / นานาชาติ',
  'Faculty / Advisor': 'คณาจารย์ / อาจารย์ที่ปรึกษา',
  'Staff / Coordinator': 'บุคลากร / ผู้ประสานงาน',
};

const AVAILABILITY_SLOT_TH_MAP: Record<string, { en: string; th: string }> = {
  weekday_morning: { en: 'Weekday Mornings', th: 'เช้าวันธรรมดา' },
  weekday_afternoon: { en: 'Weekday Afternoons', th: 'บ่ายวันธรรมดา' },
  weekday_evening: { en: 'Weekday Evenings', th: 'เย็นวันธรรมดา' },
  weekend_morning: { en: 'Weekend Mornings', th: 'เช้าวันหยุด' },
  weekend_afternoon: { en: 'Weekend Afternoons', th: 'บ่ายวันหยุด' },
  weekend_evening: { en: 'Weekend Evenings', th: 'เย็นวันหยุด' },
};

export function translateFaculty(faculty: string, lang: UiLang): string {
  if (!faculty || lang === 'en') return faculty;
  return FACULTY_TH_MAP[faculty] ?? faculty;
}

export function translateAcademicYear(year: string, lang: UiLang): string {
  if (!year || lang === 'en') return year;
  return ACADEMIC_YEAR_TH_MAP[year] ?? year;
}

export function translateMemberType(memberType: MemberType | string, lang: UiLang): string {
  if (lang === 'en') {
    if (memberType === 'teacher') return 'Teacher / Faculty';
    if (memberType === 'staff') return 'Staff';
    return 'Student';
  }
  if (memberType === 'teacher') return 'อาจารย์';
  if (memberType === 'staff') return 'บุคลากร';
  return 'นักศึกษา';
}

export function translateJoinMode(mode: JoinMode | string, lang: UiLang): string {
  if (lang === 'en') {
    if (mode === 'buddy_preferred') return 'Buddy Preferred';
    if (mode === 'solo') return 'Solo Attendee';
    return 'Open to Buddy';
  }
  if (mode === 'buddy_preferred') return 'อยากมีบัดดี้ไปด้วย';
  if (mode === 'solo') return 'เข้าร่วมคนเดียว';
  return 'ยินดีมีบัดดี้หรือไปคนเดียว';
}

export function translateJoinModeDescription(mode: JoinMode | string, lang: UiLang): string {
  if (lang === 'en') {
    if (mode === 'buddy_preferred')
      return 'I feel much more comfortable attending when paired with a buddy.';
    if (mode === 'solo') return 'Prefer registering independently without buddy matching.';
    return 'Happy to go solo or match with someone attending the same event.';
  }
  if (mode === 'buddy_preferred') return 'รู้สึกสบายใจมากกว่าเมื่อได้จับคู่บัดดี้ไปร่วมกิจกรรมด้วยกัน';
  if (mode === 'solo') return 'สะดวกเข้าร่วมกิจกรรมด้วยตัวเองโดยไม่ต้องจับคู่บัดดี้';
  return 'สะดวกทั้งไปคนเดียวหรือจับคู่กับบัดดี้ในกิจกรรมเดียวกัน';
}

export function translateSlot(slotId: string, lang: UiLang): string {
  return AVAILABILITY_SLOT_TH_MAP[slotId]?.[lang] ?? slotId;
}

export function getLocalizedActivityTitle(
  activity: Pick<ActivityWithHost, 'title' | 'title_th'>,
  lang: UiLang
): string {
  if (lang === 'th' && activity.title_th?.trim()) {
    return activity.title_th.trim();
  }
  return activity.title;
}

export function getLocalizedActivityDescription(
  activity: Pick<ActivityWithHost, 'description_en' | 'description_th'>,
  lang: UiLang
): string {
  if (lang === 'th') {
    return activity.description_th?.trim() || activity.description_en?.trim() || '';
  }
  return activity.description_en?.trim() || activity.description_th?.trim() || '';
}

export const UI_COPY = {
  en: {
    // Common
    back: 'Back',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    edit: 'Edit',
    leave: 'Leave',
    retry: 'Retry',
    refresh: 'Refresh',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    signInRegister: 'Sign In / Register',
    createActivity: 'Create Activity',
    create: 'Create',
    hostActivity: 'Host Activity',
    exploreAll: 'Explore All',
    seeAll: 'See all',
    browseSchedule: 'Browse full schedule',
    showAllActivities: 'Show All Activities',
    beginnerFriendly: 'Beginner-Friendly',
    joinedBadge: 'Joined',
    hostingBadge: 'Hosting',
    fullyBooked: 'Fully Booked',
    cancelledBadge: 'Cancelled',
    matchSuffix: '% Match',
    joinedCountSuffix: 'joined',
    spotsLeftSuffix: 'spots left',
    verified: 'Verified',
    verifiedOrganizer: 'Verified Organizer',
    kbuVerified: 'KBU Email Verified',
    restricted: 'Restricted',
    // Home
    recommendedTitle: 'Recommended For You',
    recommendedSubtitle:
      'Ranked by shared interests, languages, group size, availability & beginner-friendliness',
    featuredTitle: 'Featured Campus Highlights',
    trendingTitle: 'Trending Across KBU',
    upcomingTitle: 'Upcoming Activities',
    comfortRadar: 'Your Comfort Radar',
    adjustPrefs: 'Adjust private preferences',
    beginnerFocus: 'Beginner-Friendly Focus',
    buddyMatchingTitle: 'Buddy Matching',
    goToBuddy: 'Go to Find a Buddy',
    manageBuddy: 'Manage buddy matches',
    safeCampusTitle: 'Safe Campus Discovery',
    safeCampusDesc:
      'Buddy names remain hidden until both participants mutually accept. You can withdraw, cancel, report, or block anytime.',
    // Explore
    exploreTitle: 'Explore Activities',
    filtersLabel: 'Filters:',
    allLanguages: 'All Languages',
    anyGroupSize: 'Any Group Size',
    beginnerOnlyBtn: 'Beginner-Friendly Only',
    spotsAvailableBtn: 'Spots Available',
    sortLabel: 'Sort:',
    sortRecommended: 'Best Match',
    sortSoonest: 'Soonest',
    sortPopular: 'Most Popular',
    resetFilters: 'Reset Filters',
    noActivitiesMatch: 'No activities match those filters',
    noActivitiesMatchDesc:
      'Try resetting your filters or search keyword to discover more KBU events.',
    // Activity Detail
    editActivity: 'Edit Activity',
    reportBtn: 'Report',
    dateAndTime: 'Date & Time',
    locationLabel: 'Location',
    languagesLabel: 'Languages',
    groupVibeLabel: 'Group Vibe',
    aboutActivity: 'About This Activity',
    englishDetailsLabel: 'English Description',
    thaiDetailsLabel: 'คำอธิบายภาษาไทย',
    hostedBy: 'Hosted By',
    participantsTitle: 'Participants',
    signInToViewParticipants: 'Sign in to view attendee profiles and request a buddy.',
    noParticipantsYet: 'No participants registered yet. Be the first to join!',
    registrationTitle: 'Registration',
    registeredLabel: 'registered',
    capacityLabel: 'Capacity',
    spotsLeftCap: 'Spots Left',
    registeredStatus: 'Registered',
    chooseComfortMode: 'Choose your joining comfort mode:',
    joinActivityBtn: 'Join Activity',
    joiningBtn: 'Joining...',
    leaveActivityBtn: 'Leave Activity',
    leavingBtn: 'Leaving...',
    buddyGroupChatBtn: 'Buddy Group Chat',
    openBuddyGroupBtn: 'Open Buddy Group & Chat',
    registrationClosed: 'Registration is closed for this activity.',
    dontGoAloneTitle: "Don't Want to Go Alone?",
    dontGoAloneDesc:
      'Request a voluntary buddy for this activity. We match participants with shared languages and zero blocks, and keep names private until mutual acceptance.',
    signInToFindBuddy: 'Sign In to Find a Buddy',
    joinFirstForBuddy: 'Join this activity first to unlock buddy matching.',
    requestBuddyBtn: 'Request a Buddy',
    matchingBtn: 'Matching...',
    openFindBuddy: 'Open Find a Buddy',
    // Popups (Leave Confirm + Post-Join Buddy Group)
    leaveConfirmTitle: 'Leave this activity?',
    leaveConfirmDesc:
      'Leaving will release your reserved spot and automatically withdraw or cancel any active buddy request or match for this activity.',
    stayJoinedBtn: 'Stay Joined',
    confirmLeaveBtn: 'Confirm Leave',
    joinBuddyPopupTitle: "You're in! Join the Buddy Group?",
    joinBuddyPopupDesc:
      'Connect with fellow attendees in the Buddy Group Chat or enter voluntary buddy matching (identities stay hidden until mutual acceptance).',
    joinBuddyAndChatBtn: 'Find a Buddy & Open Group Chat',
    openGroupChatOnlyBtn: 'Open Group Chat Only',
    skipForNowBtn: 'Not Now, Stay Solo',
    // My Activities & Chat Group
    myActivitiesTitle: 'My Activities',
    myActivitiesSubtitle: 'Manage your joined events, hosted activities, and buddy group chats.',
    tabJoined: 'Joined',
    tabHosted: 'Hosted',
    tabGroupChat: 'Buddy Group Chat',
    groupChatBtn: 'Group Chat',
    findBuddyBtn: 'Find Buddy',
    selectActivityChat: 'Select an activity to open its Buddy Group Chat',
    noJoinedChatsTitle: 'No activity group chats yet',
    noJoinedChatsDesc: 'Register for an activity to unlock and chat with fellow participants and buddies.',
    chatPlaceholder: 'Write a friendly message to your activity group...',
    sendBtn: 'Send',
    chatPrivacyNote:
      'Only members who have registered for this activity can read or send messages here.',
    chatLockedNotice:
      'Group chat is only available after you register for this event.',
    joinToChatBadge: 'Register to chat',
    // Buddy Page
    findBuddyTitle: 'Find a Buddy',
    findBuddySubtitle:
      'Voluntary, privacy-protected buddy matching across activities you have joined.',
    refreshStatus: 'Refresh Status',
    howPrivacyWorks: 'How KBYOU Protects Your Privacy',
    howPrivacyWorksDesc:
      '1) Both members must join the same activity and opt into a buddy request. 2) PostgreSQL matches based on shared preferred languages and excludes any blocked users. 3) Participant identities stay hidden until both participants mutually accept.',
    // Notifications
    notificationsTitle: 'Notifications',
    markAllRead: 'Mark All as Read',
    tabAll: 'All',
    tabUnread: 'Unread',
    // Profile & Settings
    editProfileBtn: 'Edit Profile',
    comfortPrefsBtn: 'Comfort Preferences',
    confirmedBuddyTitle: 'Confirmed Buddy Activities',
    hostedActivitiesTitle: 'Hosted Activities',
    joinedActivitiesTitle: 'Joined Activities',
    interfaceLabel: 'Interface',
    settingsTitle: 'Settings & Comfort',
    settingsSubtitle:
      'Manage your private buddy preferences, appearance, blocked users, and organizer status.',
    savePrefsBtn: 'Save Private Preferences',
    themeModeLabel: 'Theme Mode',
    interfaceLangLabel: 'Interface Language',
  },
  th: {
    // Common
    back: 'ย้อนกลับ',
    save: 'บันทึก',
    cancel: 'ยกเลิก',
    close: 'ปิด',
    edit: 'แก้ไข',
    leave: 'ออกจากกิจกรรม',
    retry: 'ลองใหม่',
    refresh: 'รีเฟรช',
    signIn: 'เข้าสู่ระบบ',
    signOut: 'ออกจากระบบ',
    signInRegister: 'เข้าสู่ระบบ / สมัครสมาชิก',
    createActivity: 'สร้างกิจกรรม',
    create: 'สร้าง',
    hostActivity: 'จัดกิจกรรม',
    exploreAll: 'สำรวจทั้งหมด',
    seeAll: 'ดูทั้งหมด',
    browseSchedule: 'ดูตารางกิจกรรมทั้งหมด',
    showAllActivities: 'แสดงกิจกรรมทั้งหมด',
    beginnerFriendly: 'เหมาะสำหรับมือใหม่',
    joinedBadge: 'เข้าร่วมแล้ว',
    hostingBadge: 'ผู้จัด',
    fullyBooked: 'ที่นั่งเต็มแล้ว',
    cancelledBadge: 'ยกเลิกแล้ว',
    matchSuffix: '% เข้ากัน',
    joinedCountSuffix: 'คนเข้าร่วม',
    spotsLeftSuffix: 'ที่ว่าง',
    verified: 'ยืนยันแล้ว',
    verifiedOrganizer: 'ผู้จัดที่ยืนยันแล้ว',
    kbuVerified: 'ยืนยันอีเมล KBU',
    restricted: 'ถูกจำกัดสิทธิ์',
    // Home
    recommendedTitle: 'แนะนำสำหรับคุณ',
    recommendedSubtitle:
      'จัดอันดับตามความสนใจ ภาษา ขนาดกลุ่ม เวลาว่าง และความเป็นมิตรต่อมือใหม่ของคุณ',
    featuredTitle: 'กิจกรรมแนะนำในมหาวิทยาลัย',
    trendingTitle: 'กิจกรรมยอดนิยมใน KBU',
    upcomingTitle: 'กิจกรรมที่กำลังจะมาถึง',
    comfortRadar: 'เรดาร์ความสบายใจของคุณ',
    adjustPrefs: 'ปรับแต่งความชอบส่วนตัว',
    beginnerFocus: 'เน้นเหมาะสำหรับมือใหม่',
    buddyMatchingTitle: 'ระบบจับคู่บัดดี้',
    goToBuddy: 'ไปที่หน้าหาบัดดี้',
    manageBuddy: 'จัดการสถานะบัดดี้',
    safeCampusTitle: 'พื้นที่ปลอดภัยในรั้วมหาวิทยาลัย',
    safeCampusDesc:
      'ระบบจะซ่อนชื่อคู่บัดดี้จนกว่าทั้งสองฝ่ายจะตอบรับ สามารถยกเลิก รายงาน หรือบล็อกได้ตลอดเวลา',
    // Explore
    exploreTitle: 'สำรวจกิจกรรม',
    filtersLabel: 'ตัวกรอง:',
    allLanguages: 'ทุกภาษา',
    anyGroupSize: 'ทุกขนาดกลุ่ม',
    beginnerOnlyBtn: 'เฉพาะมือใหม่ร่วมได้',
    spotsAvailableBtn: 'ยังมีที่ว่าง',
    sortLabel: 'เรียงตาม:',
    sortRecommended: 'เหมาะกับคุณที่สุด',
    sortSoonest: 'เร็วๆ นี้',
    sortPopular: 'ยอดนิยม',
    resetFilters: 'ล้างตัวกรอง',
    noActivitiesMatch: 'ไม่พบกิจกรรมที่ตรงกับตัวกรอง',
    noActivitiesMatchDesc: 'ลองล้างตัวกรองหรือเปลี่ยนคำค้นหาเพื่อดูกิจกรรมอื่นใน KBU',
    // Activity Detail
    editActivity: 'แก้ไขกิจกรรม',
    reportBtn: 'รายงาน',
    dateAndTime: 'วันและเวลา',
    locationLabel: 'สถานที่',
    languagesLabel: 'ภาษาที่ใช้',
    groupVibeLabel: 'ขนาดกลุ่ม',
    aboutActivity: 'เกี่ยวกับกิจกรรมนี้',
    englishDetailsLabel: 'รายละเอียดภาษาอังกฤษ',
    thaiDetailsLabel: 'คำอธิบายภาษาไทย',
    hostedBy: 'จัดโดย',
    participantsTitle: 'ผู้เข้าร่วมกิจกรรม',
    signInToViewParticipants: 'เข้าสู่ระบบเพื่อดูรายชื่อผู้เข้าร่วมและขอบัดดี้',
    noParticipantsYet: 'ยังไม่มีผู้ลงทะเบียน มาเป็นคนแรกที่เข้าร่วมเลย!',
    registrationTitle: 'การลงทะเบียน',
    registeredLabel: 'ลงทะเบียนแล้ว',
    capacityLabel: 'รับสูงสุด',
    spotsLeftCap: 'ที่ว่าง',
    registeredStatus: 'ลงทะเบียนแล้ว',
    chooseComfortMode: 'เลือกรูปแบบการเข้าร่วมที่คุณสบายใจ:',
    joinActivityBtn: 'เข้าร่วมกิจกรรม',
    joiningBtn: 'กำลังลงทะเบียน...',
    leaveActivityBtn: 'ออกจากกิจกรรม',
    leavingBtn: 'กำลังออก...',
    buddyGroupChatBtn: 'แชทกลุ่มบัดดี้',
    openBuddyGroupBtn: 'เปิดแชทกลุ่มบัดดี้',
    registrationClosed: 'ปิดรับลงทะเบียนสำหรับกิจกรรมนี้แล้ว',
    dontGoAloneTitle: 'ไม่อยากไปคนเดียวใช่ไหม?',
    dontGoAloneDesc:
      'ส่งคำขอจับคู่บัดดี้แบบสมัครใจสำหรับกิจกรรมนี้ ระบบจับคู่จากภาษาที่ใช้ร่วมกัน และไม่เปิดเผยตัวตนจนกว่าทั้งสองฝ่ายจะยอมรับ',
    signInToFindBuddy: 'เข้าสู่ระบบเพื่อหาบัดดี้',
    joinFirstForBuddy: 'ลงทะเบียนเข้าร่วมกิจกรรมก่อนเพื่อเปิดใช้ระบบจับคู่บัดดี้',
    requestBuddyBtn: 'ขอบัดดี้สำหรับกิจกรรมนี้',
    matchingBtn: 'กำลังจับคู่...',
    openFindBuddy: 'เปิดหน้าหาบัดดี้',
    // Popups
    leaveConfirmTitle: 'ยืนยันการออกจากกิจกรรม?',
    leaveConfirmDesc:
      'หากออกจากกิจกรรม ที่นั่งของคุณจะถูกปล่อยว่าง และคำขอหรือการจับคู่บัดดี้ในกิจกรรมนี้จะถูกยกเลิกโดยอัตโนมัติ',
    stayJoinedBtn: 'อยู่ร่วมกิจกรรมต่อ',
    confirmLeaveBtn: 'ยืนยันออกจากกิจกรรม',
    joinBuddyPopupTitle: 'ลงทะเบียนสำเร็จ! ต้องการเข้าร่วมกลุ่มบัดดี้ไหม?',
    joinBuddyPopupDesc:
      'ทักทายเพื่อนร่วมกิจกรรมในแชทกลุ่ม หรือส่งคำขอจับคู่บัดดี้แบบส่วนตัว (ระบบไม่เปิดเผยชื่อจนกว่าจะยอมรับทั้งสองฝ่าย)',
    joinBuddyAndChatBtn: 'หาบัดดี้ & เปิดแชทกลุ่ม',
    openGroupChatOnlyBtn: 'เปิดแชทกลุ่มอย่างเดียว',
    skipForNowBtn: 'ยังไม่เข้าร่วม ไปคนเดียวก่อน',
    // My Activities & Chat Group
    myActivitiesTitle: 'กิจกรรมของฉัน',
    myActivitiesSubtitle: 'จัดการกิจกรรมที่เข้าร่วม กิจกรรมที่คุณจัด และแชทกลุ่มบัดดี้',
    tabJoined: 'ที่เข้าร่วม',
    tabHosted: 'ที่ฉันจัด',
    tabGroupChat: 'แชทกลุ่มบัดดี้',
    groupChatBtn: 'แชทกลุ่ม',
    findBuddyBtn: 'หาบัดดี้',
    selectActivityChat: 'เลือกกิจกรรมเพื่อเปิดห้องแชทกลุ่มบัดดี้',
    noJoinedChatsTitle: 'ยังไม่มีห้องแชทกลุ่มกิจกรรม',
    noJoinedChatsDesc: 'ลงทะเบียนเข้าร่วมกิจกรรมก่อนเพื่อเปิดแชทพูดคุยกับเพื่อนร่วมกิจกรรมและบัดดี้',
    chatPlaceholder: 'พิมพ์ข้อความทักทายเพื่อนๆ ในกลุ่มกิจกรรม...',
    sendBtn: 'ส่งข้อความ',
    chatPrivacyNote: 'เฉพาะสมาชิกที่ลงทะเบียนเข้าร่วมกิจกรรมนี้แล้วเท่านั้นที่อ่านและส่งข้อความได้',
    chatLockedNotice: 'ห้องแชทกลุ่มจะเปิดให้ใช้งานเฉพาะสมาชิกที่ลงทะเบียนเข้าร่วมกิจกรรมแล้วเท่านั้น',
    joinToChatBadge: 'ลงทะเบียนเพื่อแชท',
    // Buddy Page
    findBuddyTitle: 'หาบัดดี้ร่วมกิจกรรม',
    findBuddySubtitle: 'จับคู่บัดดี้แบบสมัครใจและปลอดภัยสำหรับกิจกรรมที่คุณเข้าร่วมแล้ว',
    refreshStatus: 'อัปเดตสถานะ',
    howPrivacyWorks: 'วิธีที่ KBYOU ปกป้องความเป็นส่วนตัวของคุณ',
    howPrivacyWorksDesc:
      '1) ทั้งสองฝ่ายต้องลงทะเบียนกิจกรรมเดียวกันและกดขอบัดดี้ 2) ระบบจับคู่จากภาษาที่ใช้ร่วมกันและตัดผู้ใช้ที่ถูกบล็อกออก 3) ชื่อและโปรไฟล์จะถูกซ่อนจนกว่าทั้งคู่จะตอบรับตรงกัน',
    // Notifications
    notificationsTitle: 'การแจ้งเตือน',
    markAllRead: 'อ่านทั้งหมดแล้ว',
    tabAll: 'ทั้งหมด',
    tabUnread: 'ยังไม่อ่าน',
    // Profile & Settings
    editProfileBtn: 'แก้ไขโปรไฟล์',
    comfortPrefsBtn: 'ความชอบส่วนตัว',
    confirmedBuddyTitle: 'กิจกรรมที่จับคู่บัดดี้สำเร็จ',
    hostedActivitiesTitle: 'กิจกรรมที่จัด',
    joinedActivitiesTitle: 'กิจกรรมที่เข้าร่วม',
    interfaceLabel: 'ภาษาหน้าจอ',
    settingsTitle: 'ตั้งค่า & ความสบายใจส่วนตัว',
    settingsSubtitle: 'จัดการความชอบในการจับคู่บัดดี้ ธีม ผู้ใช้ที่บล็อก และสถานะผู้จัดกิจกรรม',
    savePrefsBtn: 'บันทึกความชอบส่วนตัว',
    themeModeLabel: 'โหมดสีหน้าจอ',
    interfaceLangLabel: 'ภาษาหน้าจอ',
  },
} as const;

export type UiKey = keyof typeof UI_COPY.en;

export function tr(key: UiKey, lang: UiLang): string {
  return UI_COPY[lang]?.[key] ?? UI_COPY.en[key];
}
