import {useState} from 'react';
import {RotateCw, Trash2, X} from 'lucide-react';
import {
  WEEK_DAYS,
  WEEK_DAY_LABELS,
  flipAmPm,
  formatTimeArabicFull,
  type LessonEntry,
  type WeekDayKey,
} from '../data/weeklySchedule';

interface LessonModalProps {
  mode: 'create' | 'edit';
  initialLesson: LessonEntry;
  onClose: () => void;
  onSave: (lesson: LessonEntry) => void;
  onDelete?: (id: string) => void;
}

export function LessonModal({
  mode,
  initialLesson,
  onClose,
  onSave,
  onDelete,
}: LessonModalProps) {
  const [day, setDay] = useState<WeekDayKey>(initialLesson.day);
  const [subject, setSubject] = useState(initialLesson.subject);
  const [startTime, setStartTime] = useState(initialLesson.startTime);
  const [endTime, setEndTime] = useState(initialLesson.endTime ?? '');
  const [duration, setDuration] = useState(initialLesson.duration);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !startTime.trim()) return;
    onSave({
      id: initialLesson.id,
      day,
      subject: subject.trim(),
      startTime,
      endTime: endTime.trim() ? endTime : undefined,
      duration: duration.trim() || 'غير محددة',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'إضافة حصة' : 'تعديل الحصة'}
    >
      <div className="cozy-card w-full max-w-md rounded-t-[28px] border border-[#EFE3DD] bg-[#FFFFFF] p-6 sm:rounded-[28px] dark:border-[#3B2F4A] dark:bg-[#241C2E]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#2F2329] dark:text-[#F5EFF8]">
            {mode === 'create' ? 'إضافة حصة جديدة' : 'تعديل الحصة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6E5D66] transition-colors hover:bg-[#FDF7F4] dark:text-[#BEB0CE] dark:hover:bg-[#2F253B]"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-[#5C4C54] dark:text-[#D5C9E2]">
            اليوم
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as WeekDayKey)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#EFE3DD] bg-[#FDF7F4] px-3 text-sm font-medium text-[#2F2329] focus:border-[#B95770] focus:outline-none dark:border-[#3B2F4A] dark:bg-[#2F253B] dark:text-[#F5EFF8]"
            >
              {WEEK_DAYS.map((d) => (
                <option key={d} value={d}>
                  {WEEK_DAY_LABELS[d]}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-[#5C4C54] dark:text-[#D5C9E2]">
            المادة
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثال: أحياء، فيزياء، عربي..."
              className="mt-1.5 h-11 w-full rounded-xl border border-[#EFE3DD] bg-[#FDF7F4] px-3.5 text-sm text-[#2F2329] focus:border-[#B95770] focus:outline-none dark:border-[#3B2F4A] dark:bg-[#2F253B] dark:text-[#F5EFF8]"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#5C4C54] dark:text-[#D5C9E2]">
                وقت البداية {startTime ? `(${formatTimeArabicFull(startTime)})` : ''}
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-11 flex-1 rounded-xl border border-[#EFE3DD] bg-[#FDF7F4] px-2.5 text-sm tabular-nums text-[#2F2329] focus:border-[#B95770] focus:outline-none dark:border-[#3B2F4A] dark:bg-[#2F253B] dark:text-[#F5EFF8]"
                />
                <button
                  type="button"
                  disabled={!startTime}
                  onClick={() => startTime && setStartTime(flipAmPm(startTime))}
                  title="تبديل صباحًا / مساءً"
                  className="flex h-11 items-center gap-1 rounded-xl border border-[#EFE3DD] bg-[#FDF7F4] px-2.5 text-xs font-semibold text-[#5C4C54] hover:bg-[#F7EFEA] disabled:opacity-40 dark:border-[#3B2F4A] dark:bg-[#2F253B] dark:text-[#D5C9E2]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  ص/م
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C4C54] dark:text-[#D5C9E2]">
                وقت النهاية — اختياري {endTime ? `(${formatTimeArabicFull(endTime)})` : ''}
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="h-11 flex-1 rounded-xl border border-[#EFE3DD] bg-[#FDF7F4] px-2.5 text-sm tabular-nums text-[#2F2329] focus:border-[#B95770] focus:outline-none dark:border-[#3B2F4A] dark:bg-[#2F253B] dark:text-[#F5EFF8]"
                />
                <button
                  type="button"
                  disabled={!endTime}
                  onClick={() => endTime && setEndTime(flipAmPm(endTime))}
                  title="تبديل صباحًا / مساءً"
                  className="flex h-11 items-center gap-1 rounded-xl border border-[#EFE3DD] bg-[#FDF7F4] px-2.5 text-xs font-semibold text-[#5C4C54] hover:bg-[#F7EFEA] disabled:opacity-40 dark:border-[#3B2F4A] dark:bg-[#2F253B] dark:text-[#D5C9E2]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  ص/م
                </button>
              </div>
            </div>
          </div>

          <label className="block text-xs font-semibold text-[#5C4C54] dark:text-[#D5C9E2]">
            المدة
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="مثال: ساعتين، ساعتين ونصف..."
              className="mt-1.5 h-11 w-full rounded-xl border border-[#EFE3DD] bg-[#FDF7F4] px-3.5 text-sm text-[#2F2329] focus:border-[#B95770] focus:outline-none dark:border-[#3B2F4A] dark:bg-[#2F253B] dark:text-[#F5EFF8]"
            />
          </label>

          <div className="flex items-center justify-between gap-2 pt-2">
            {mode === 'edit' && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(initialLesson.id)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#9B3F58] hover:bg-[#FCF0F3] dark:text-[#F4BAC8] dark:hover:bg-[#E58FA3]/15"
              >
                <Trash2 className="h-4 w-4" />
                حذف
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-[#EFE3DD] px-4 text-sm font-medium text-[#5C4C54] hover:bg-[#FDF7F4] dark:border-[#3B2F4A] dark:text-[#D5C9E2] dark:hover:bg-[#2F253B]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#B95770] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#A34960] dark:bg-[#E58FA3] dark:text-[#1E1420] dark:hover:bg-[#EFA5B6]"
              >
                حفظ
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
