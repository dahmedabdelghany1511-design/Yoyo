import {useEffect, useMemo, useState} from 'react';
import {
  Calendar,
  CalendarDays,
  Clock,
  Edit3,
  Moon,
  Plus,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  WEEK_DAYS,
  WEEK_DAY_LABELS,
  createDefaultLessons,
  formatTimeArabicFull,
  getSubjectTone,
  getTodayWeekDayKey,
  timeToMinutes,
  type LessonEntry,
  type WeekDayKey,
} from './data/weeklySchedule';
import {LessonModal} from './components/LessonModal';

const STORAGE_KEY = 'weekly_lessons_schedule_v1';
const THEME_KEY = 'weekly_lessons_theme_v1';

type ViewMode = 'week' | 'day';

function loadLessons(): LessonEntry[] {
  if (typeof window === 'undefined') return createDefaultLessons();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultLessons();
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter(
        (item): item is LessonEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as LessonEntry).id === 'string' &&
          typeof (item as LessonEntry).day === 'string' &&
          typeof (item as LessonEntry).subject === 'string' &&
          typeof (item as LessonEntry).startTime === 'string' &&
          typeof (item as LessonEntry).duration === 'string'
      );
    }
    if (Array.isArray(parsed) && parsed.length === 0) return [];
    return createDefaultLessons();
  } catch {
    return createDefaultLessons();
  }
}

function loadTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(THEME_KEY);
  return saved === 'dark' ? 'dark' : 'light';
}

export default function App() {
  const todayKey = useMemo(() => getTodayWeekDayKey(), []);
  const [lessons, setLessons] = useState<LessonEntry[]>(loadLessons);
  const [theme, setTheme] = useState<'light' | 'dark'>(loadTheme);
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [selectedDay, setSelectedDay] = useState<WeekDayKey>(todayKey);
  const [modalState, setModalState] = useState<{
    mode: 'create' | 'edit';
    lesson: LessonEntry;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#18131E' : '#FDF7F4');
    }
  }, [theme]);

  // Auto-save lessons to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lessons));
    } catch {
      // ignore storage errors
    }
  }, [lessons]);

  const lessonsByDay = useMemo(() => {
    const map: Record<WeekDayKey, LessonEntry[]> = {
      saturday: [],
      sunday: [],
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
    };
    for (const lesson of lessons) {
      if (map[lesson.day]) {
        map[lesson.day].push(lesson);
      }
    }
    for (const day of WEEK_DAYS) {
      map[day].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    }
    return map;
  }, [lessons]);

  const openAddModal = (day: WeekDayKey = selectedDay) => {
    setModalState({
      mode: 'create',
      lesson: {
        id: `lesson_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        day,
        subject: '',
        startTime: '',
        endTime: '',
        duration: '',
      },
    });
  };

  const openEditModal = (lesson: LessonEntry) => {
    setModalState({mode: 'edit', lesson});
  };

  const handleSave = (saved: LessonEntry) => {
    if (!modalState) return;
    if (modalState.mode === 'create') {
      setLessons((prev) => [...prev, saved]);
    } else {
      setLessons((prev) => prev.map((l) => (l.id === saved.id ? saved : l)));
    }
    setSelectedDay(saved.day);
    setModalState(null);
  };

  const handleDelete = (id: string) => {
    setLessons((prev) => prev.filter((l) => l.id !== id));
    setModalState(null);
  };

  const handleReset = () => {
    setLessons(createDefaultLessons());
    setConfirmReset(false);
  };

  const formatTimeDisplay = (lesson: LessonEntry) => {
    const start = formatTimeArabicFull(lesson.startTime);
    if (lesson.endTime) {
      return `${start} – ${formatTimeArabicFull(lesson.endTime)}`;
    }
    return start;
  };

  return (
    <div className="min-h-screen text-[#2F2329] transition-colors duration-200 dark:text-[#F5EFF8]">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#EFE3DD] bg-[#FDF7F4]/90 backdrop-blur-md dark:border-[#352A44] dark:bg-[#18131E]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <h1 className="whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-[#2F2329] sm:text-xl dark:text-[#F5EFF8]">
            جدول الدروس الأسبوعي
          </h1>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE3DD] bg-[#FFFFFF] text-[#5C4C54] transition-colors hover:bg-[#FDF1EC] dark:border-[#3B2F4A] dark:bg-[#241C2E] dark:text-[#D5C9E2] dark:hover:bg-[#2F253B]"
              aria-label={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4.5 w-4.5 text-[#F4C7B8]" />
              ) : (
                <Moon className="h-4.5 w-4.5 text-[#6F5A9E]" />
              )}
            </button>

            <button
              onClick={() => openAddModal(selectedDay)}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#B95770] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#A34960] sm:text-sm dark:bg-[#E58FA3] dark:text-[#1E1420] dark:hover:bg-[#EFA5B6]"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">إضافة حصة</span>
              <span className="sm:hidden">إضافة</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* View Mode Switcher & Day Indicator */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[#EFE3DD] bg-[#FFFFFF] p-1 sm:inline-flex dark:border-[#3B2F4A] dark:bg-[#241C2E]">
            <button
              onClick={() => setViewMode('week')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-all ${
                viewMode === 'week'
                  ? 'bg-[#FCF0F3] text-[#A4435C] dark:bg-[#E58FA3]/18 dark:text-[#F4B9C8]'
                  : 'text-[#6E5D66] hover:text-[#2F2329] dark:text-[#BEB0CE] dark:hover:text-[#F5EFF8]'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              عرض الأسبوع
            </button>
            <button
              onClick={() => setViewMode('day')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-all ${
                viewMode === 'day'
                  ? 'bg-[#FCF0F3] text-[#A4435C] dark:bg-[#E58FA3]/18 dark:text-[#F4B9C8]'
                  : 'text-[#6E5D66] hover:text-[#2F2329] dark:text-[#BEB0CE] dark:hover:text-[#F5EFF8]'
              }`}
            >
              <Calendar className="h-4 w-4" />
              عرض يوم محدد
            </button>
          </div>

          <p className="text-xs text-[#6E5D66] dark:text-[#BEB0CE]">
            اليوم: <span className="font-semibold text-[#2F2329] dark:text-[#F5EFF8]">{WEEK_DAY_LABELS[todayKey]}</span>
            <span aria-hidden="true"> · </span>
            <span>اضغطي على أي حصة للتعديل اليدوي السريع</span>
          </p>
        </div>

        {/* FULL WEEK VIEW */}
        {viewMode === 'week' && (
          <section
            key="week"
            className="animate-tab-enter grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            aria-label="الجدول الأسبوعي الكامل"
          >
            {WEEK_DAYS.map((day) => {
              const items = lessonsByDay[day];
              const isToday = day === todayKey;
              return (
                <div
                  key={day}
                  className={`cozy-card flex flex-col rounded-[24px] border p-5 transition-colors ${
                    isToday
                      ? 'border-[#E58FA3] bg-[#FFFFFF] dark:border-[#E58FA3]/80 dark:bg-[#241C2E]'
                      : 'border-[#EFE3DD] bg-[#FFFFFF] dark:border-[#3B2F4A] dark:bg-[#241C2E]'
                  }`}
                >
                  <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#F4ECE7] pb-3 dark:border-[#352A44]">
                    <div className="flex items-baseline gap-2">
                      <h2 className="font-display text-lg font-extrabold text-[#2F2329] dark:text-[#F5EFF8]">
                        {WEEK_DAY_LABELS[day]}
                      </h2>
                      {isToday && (
                        <span className="text-xs font-semibold text-[#B95770] dark:text-[#E58FA3]">
                          اليوم
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => openAddModal(day)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E5D66] transition-colors hover:bg-[#FDF7F4] hover:text-[#2F2329] dark:text-[#BEB0CE] dark:hover:bg-[#2F253B]"
                      aria-label={`إضافة حصة ليوم ${WEEK_DAY_LABELS[day]}`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {items.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#6E5D66] dark:text-[#BEB0CE]">
                      لا توجد حصص مسجلة
                    </p>
                  ) : (
                    <div className="flex-1 space-y-2.5">
                      {items.map((lesson) => (
                        <button
                          key={lesson.id}
                          onClick={() => openEditModal(lesson)}
                          className={`group flex w-full flex-col gap-1.5 rounded-2xl border p-3.5 text-right transition-transform duration-150 hover:scale-[1.01] active:scale-[0.99] ${getSubjectTone(
                            lesson.subject
                          )}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-base font-bold">
                              {lesson.subject}
                            </span>
                            <Edit3 className="h-3.5 w-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
                          </div>
                          <div className="flex items-center gap-1.5 text-xs font-medium tabular-nums opacity-95">
                            <Clock className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            <span>{formatTimeDisplay(lesson)}</span>
                          </div>
                          <p className="text-xs opacity-85">المدة: {lesson.duration}</p>
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => {
                      setSelectedDay(day);
                      setViewMode('day');
                    }}
                    className="mt-4 pt-2 text-center text-xs font-medium text-[#6E5D66] transition-colors hover:text-[#B95770] dark:text-[#BEB0CE] dark:hover:text-[#E58FA3]"
                  >
                    عرض اليوم منفردًا
                  </button>
                </div>
              );
            })}
          </section>
        )}

        {/* SINGLE DAY VIEW */}
        {viewMode === 'day' && (
          <section key="day" className="animate-tab-enter space-y-5" aria-label="عرض يوم محدد">
            {/* Day Selector Strip */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {WEEK_DAYS.map((day) => {
                const isSelected = day === selectedDay;
                const isToday = day === todayKey;
                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-2xl border px-4 text-sm font-semibold transition-all ${
                      isSelected
                        ? 'border-[#B95770] bg-[#B95770] text-white dark:border-[#E58FA3] dark:bg-[#E58FA3] dark:text-[#1E1420]'
                        : 'border-[#EFE3DD] bg-[#FFFFFF] text-[#2F2329] hover:bg-[#FDF1EC] dark:border-[#3B2F4A] dark:bg-[#241C2E] dark:text-[#F5EFF8] dark:hover:bg-[#2F253B]'
                    }`}
                  >
                    {WEEK_DAY_LABELS[day]}
                    {isToday ? ' · اليوم' : ''}
                  </button>
                );
              })}
            </div>

            <div className="cozy-card rounded-[28px] border border-[#EFE3DD] bg-[#FFFFFF] p-5 sm:p-7 dark:border-[#3B2F4A] dark:bg-[#241C2E]">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F4ECE7] pb-4 dark:border-[#352A44]">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[#2F2329] dark:text-[#F5EFF8]">
                    {WEEK_DAY_LABELS[selectedDay]}
                    {selectedDay === todayKey && (
                      <span className="mr-2 text-sm font-semibold text-[#B95770] dark:text-[#E58FA3]">
                        (اليوم)
                      </span>
                    )}
                  </h2>
                </div>
                <button
                  onClick={() => openAddModal(selectedDay)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EFE3DD] bg-[#FDF7F4] px-3.5 text-xs font-semibold text-[#2F2329] hover:bg-[#FDF1EC] dark:border-[#3B2F4A] dark:bg-[#2F253B] dark:text-[#F5EFF8]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  إضافة حصة لهذا اليوم
                </button>
              </div>

              {lessonsByDay[selectedDay].length === 0 ? (
                <p className="py-12 text-center text-sm text-[#6E5D66] dark:text-[#BEB0CE]">
                  لا توجد حصص مسجلة ليوم {WEEK_DAY_LABELS[selectedDay]}.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {lessonsByDay[selectedDay].map((lesson) => (
                    <button
                      key={lesson.id}
                      onClick={() => openEditModal(lesson)}
                      className={`group flex flex-col gap-2 rounded-2xl border p-5 text-right transition-transform duration-150 hover:scale-[1.01] active:scale-[0.99] ${getSubjectTone(
                        lesson.subject
                      )}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xl font-bold">{lesson.subject}</h3>
                        <Edit3 className="h-4 w-4 shrink-0 opacity-65 transition-opacity group-hover:opacity-100" />
                      </div>
                      <div className="flex items-center gap-2 text-sm font-semibold tabular-nums">
                        <Clock className="h-4 w-4 shrink-0 opacity-80" />
                        <span>{formatTimeDisplay(lesson)}</span>
                      </div>
                      <p className="text-sm opacity-90">المدة: {lesson.duration}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Quiet Footer with safe reset */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE3DD] pt-5 text-xs text-[#6E5D66] dark:border-[#352A44] dark:text-[#BEB0CE]">
          <span>التعديلات تُحفظ تلقائيًا على جهازك.</span>

          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium transition-colors hover:bg-[#FCF0F3] hover:text-[#A4435C] dark:hover:bg-[#E58FA3]/15 dark:hover:text-[#F4B9C8]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              استعادة الجدول الافتراضي
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span>هل أنتِ متأكدة؟</span>
              <button
                onClick={handleReset}
                className="rounded-lg bg-[#9B3F58] px-3 py-1 font-semibold text-white hover:bg-[#823248]"
              >
                نعم، استعادة
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-[#EFE3DD] px-3 py-1 hover:bg-[#FFFFFF] dark:border-[#3B2F4A]"
              >
                إلغاء
              </button>
            </div>
          )}
        </footer>
      </main>

      {modalState && (
        <LessonModal
          mode={modalState.mode}
          initialLesson={modalState.lesson}
          onClose={() => setModalState(null)}
          onSave={handleSave}
          onDelete={modalState.mode === 'edit' ? handleDelete : undefined}
        />
      )}
    </div>
  );
}
