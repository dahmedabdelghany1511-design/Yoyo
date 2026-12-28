export type WeekDayKey =
  | 'saturday'
  | 'sunday'
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday';

export interface LessonEntry {
  id: string;
  day: WeekDayKey;
  subject: string;
  startTime: string; // 24h "HH:MM"
  endTime?: string;  // 24h "HH:MM" (only when explicitly specified)
  duration: string;  // e.g. "ساعتين" | "ساعتين ونصف"
}

export const WEEK_DAYS: WeekDayKey[] = [
  'saturday',
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
];

export const WEEK_DAY_LABELS: Record<WeekDayKey, string> = {
  saturday: 'السبت',
  sunday: 'الأحد',
  monday: 'الاثنين',
  tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء',
  thursday: 'الخميس',
  friday: 'الجمعة',
};

export function getTodayWeekDayKey(): WeekDayKey {
  const idx = new Date().getDay(); // 0=Sunday .. 6=Saturday
  const map: WeekDayKey[] = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];
  return map[idx];
}

export function timeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function formatTimeArabicFull(timeStr: string): string {
  const total = timeToMinutes(timeStr);
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const period = h24 >= 12 ? 'مساءً' : 'صباحًا';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function flipAmPm(timeStr: string): string {
  const total = timeToMinutes(timeStr);
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const flipped = (h24 + 12) % 24;
  return `${String(flipped).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getSubjectTone(subject: string): string {
  const s = subject.trim();
  if (s.includes('أحياء') || s.includes('احياء')) {
    return 'bg-[#ECF4EF] text-[#2F5D46] border-[#D6E7DC] dark:bg-[#8CC6A6]/12 dark:text-[#B5E2C9] dark:border-[#345443]';
  }
  if (s.includes('فيزياء')) {
    return 'bg-[#FCF0F3] text-[#9B3F58] border-[#F2D5DD] dark:bg-[#E58FA3]/12 dark:text-[#F4BAC8] dark:border-[#533544]';
  }
  if (s.includes('إنجليزي') || s.includes('انجليزي')) {
    return 'bg-[#F4F0FA] text-[#5C468E] border-[#E1D8F1] dark:bg-[#C5B4E3]/12 dark:text-[#DDD3F3] dark:border-[#44385D]';
  }
  if (s.includes('فرنساوي')) {
    return 'bg-[#FDF1EC] text-[#8C4D36] border-[#F3D8CE] dark:bg-[#F4C7B8]/12 dark:text-[#F6D3C7] dark:border-[#573B35]';
  }
  if (s.includes('كيمياء')) {
    return 'bg-[#EEF4F8] text-[#355A74] border-[#D4E3ED] dark:bg-[#8BBAD8]/12 dark:text-[#B9D8EC] dark:border-[#344A5B]';
  }
  if (s.includes('عربي')) {
    return 'bg-[#F9F2EA] text-[#78512F] border-[#ECDEC9] dark:bg-[#DFBC93]/12 dark:text-[#EDD0AE] dark:border-[#52402F]';
  }
  return 'bg-[#FDF7F4] text-[#4C3D45] border-[#EFE3DD] dark:bg-[#2F253B] dark:text-[#E7DDF0] dark:border-[#3E324E]';
}

export function createDefaultLessons(): LessonEntry[] {
  return [
    // السبت
    {id: 'sat_en', day: 'saturday', subject: 'إنجليزي', startTime: '08:00', duration: 'ساعتين'},
    {id: 'sat_ph', day: 'saturday', subject: 'فيزياء', startTime: '11:00', duration: 'ساعتين'},
    {id: 'sat_bi', day: 'saturday', subject: 'أحياء', startTime: '13:00', duration: 'ساعتين'},
    {id: 'sat_fr', day: 'saturday', subject: 'فرنساوي', startTime: '17:00', duration: 'ساعتين'},

    // الأحد
    {id: 'sun_ch', day: 'sunday', subject: 'كيمياء', startTime: '16:00', duration: 'ساعتين'},

    // الاثنين
    {id: 'mon_ar1', day: 'monday', subject: 'عربي', startTime: '10:00', duration: 'ساعتين'},
    {id: 'mon_ar2', day: 'monday', subject: 'عربي', startTime: '19:00', duration: 'ساعتين'},

    // الثلاثاء
    {id: 'tue_en', day: 'tuesday', subject: 'إنجليزي', startTime: '08:00', duration: 'ساعتين'},
    {id: 'tue_ph', day: 'tuesday', subject: 'فيزياء', startTime: '11:00', duration: 'ساعتين'},
    {id: 'tue_bi', day: 'tuesday', subject: 'أحياء', startTime: '13:00', duration: 'ساعتين'},
    {id: 'tue_fr', day: 'tuesday', subject: 'فرنساوي', startTime: '17:00', duration: 'ساعتين'},

    // الأربعاء
    {id: 'wed_ch', day: 'wednesday', subject: 'كيمياء', startTime: '16:00', duration: 'ساعتين'},

    // الخميس
    {id: 'thu_ar1', day: 'thursday', subject: 'عربي', startTime: '10:00', duration: 'ساعتين'},
    {id: 'thu_ar2', day: 'thursday', subject: 'عربي', startTime: '19:00', duration: 'ساعتين'},

    // الجمعة
    {
      id: 'fri_bi_rev',
      day: 'friday',
      subject: 'مراجعة أحياء',
      startTime: '14:00',
      endTime: '16:30',
      duration: 'ساعتين ونصف',
    },
  ];
}
