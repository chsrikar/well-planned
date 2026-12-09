import { useEffect, useState, type FormEvent } from 'react';
import {
  addMonths,
  format,
  getDay,
  getDaysInMonth,
  parseISO,
  startOfMonth,
} from 'date-fns';
import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Droplets,
  Moon,
  MoreHorizontal,
  PhoneOff,
  Trash2,
  X,
} from 'lucide-react';
import type { RitualIcon } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

interface LittleRitualsModalProps {
  open: boolean;
  initialDate: string;
  onClose: () => void;
}

const ICON_MAP: Record<RitualIcon, typeof Activity> = {
  activity: Activity,
  'phone-off': PhoneOff,
  moon: Moon,
  droplets: Droplets,
  book: BookOpen,
  coffee: Coffee,
};

const RITUAL_COLORS = [
  { fill: 'var(--cat-break)', soft: 'var(--cat-break-bg)', text: 'var(--cat-break-text)' },
  { fill: 'var(--cat-focus)', soft: 'var(--cat-focus-bg)', text: 'var(--cat-focus-text)' },
  { fill: 'var(--cat-meeting)', soft: 'var(--cat-meeting-bg)', text: 'var(--cat-meeting-text)' },
  { fill: 'var(--cat-personal)', soft: 'var(--cat-personal-bg)', text: 'var(--cat-personal-text)' },
  { fill: 'var(--cat-health)', soft: 'var(--cat-health-bg)', text: 'var(--cat-health-text)' },
];

export function pickRitualIcon(label: string): RitualIcon {
  const lower = label.toLowerCase();
  if (/read|book|journal|write|study/.test(lower)) return 'book';
  if (/water|drink|hydrat/.test(lower)) return 'droplets';
  if (/phone|screen|social|scroll/.test(lower)) return 'phone-off';
  if (/sleep|night|calm|wind|meditat|breath/.test(lower)) return 'moon';
  if (/tea|coffee|mug|breakfast/.test(lower)) return 'coffee';
  return 'activity';
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function LittleRitualsModal({
  open,
  initialDate,
  onClose,
}: LittleRitualsModalProps) {
  const rituals = useBurrowStore((s) => s.rituals);
  const ritualLogs = useBurrowStore((s) => s.ritualLogs);
  const toggleRitualForDate = useBurrowStore((s) => s.toggleRitualForDate);
  const addRitual = useBurrowStore((s) => s.addRitual);
  const deleteRitual = useBurrowStore((s) => s.deleteRitual);

  const [monthAnchor, setMonthAnchor] = useState<Date>(() =>
    startOfMonth(parseISO(initialDate)),
  );
  const [newLabel, setNewLabel] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMonthAnchor(startOfMonth(parseISO(initialDate)));
      setOpenMenuId(null);
    }
  }, [open, initialDate]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (openMenuId) {
          setOpenMenuId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, openMenuId, onClose]);

  if (!open) return null;

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const todayMonthPrefix = format(today, 'yyyy-MM');
  const viewingMonthPrefix = format(monthAnchor, 'yyyy-MM');
  const daysInMonth = getDaysInMonth(monthAnchor);
  const leadingBlanks = (getDay(monthAnchor) + 6) % 7; // Mon=0 .. Sun=6

  const denominatorDays =
    viewingMonthPrefix === todayMonthPrefix
      ? today.getDate()
      : daysInMonth;

  const previewIcon = pickRitualIcon(newLabel);
  const PreviewIconComp = ICON_MAP[previewIcon];

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    addRitual(trimmed, pickRitualIcon(trimmed));
    setNewLabel('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rituals-modal-title"
        className="max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-t-[24px] border border-border bg-bg p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[24px] sm:p-7"
      >
        {/* Modal Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-text-secondary">Small steps, every day</p>
            <h2
              id="rituals-modal-title"
              className="font-serif text-2xl font-medium text-text-primary sm:text-3xl"
            >
              Little{' '}
              <span style={{ color: 'var(--accent-primary)' }} className="font-semibold">
                rituals
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-inner border border-border bg-surface-solid px-1.5 py-1">
              <button
                type="button"
                onClick={() => setMonthAnchor((d) => addMonths(d, -1))}
                aria-label="Previous month"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[110px] text-center text-xs font-medium text-text-primary">
                {format(monthAnchor, 'MMMM yyyy')}
              </span>
              <button
                type="button"
                onClick={() => setMonthAnchor((d) => addMonths(d, 1))}
                aria-label="Next month"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close little rituals"
              className="flex h-9 w-9 items-center justify-center rounded-inner border border-border bg-surface-solid text-text-secondary hover:text-text-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Monthly Ritual Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rituals.map((ritual, idx) => {
            const palette = RITUAL_COLORS[idx % RITUAL_COLORS.length]!;
            const Icon = ICON_MAP[ritual.icon] ?? Activity;

            let checkedCount = 0;
            for (let day = 1; day <= daysInMonth; day++) {
              const dateStr = `${viewingMonthPrefix}-${String(day).padStart(2, '0')}`;
              if (ritualLogs[dateStr]?.includes(ritual.id)) {
                checkedCount++;
              }
            }

            const menuOpen = openMenuId === ritual.id;

            return (
              <div
                key={ritual.id}
                className="burrow-card relative flex flex-col justify-between bg-surface-solid p-4"
              >
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: palette.soft,
                          color: palette.text,
                        }}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <h3 className="truncate text-sm font-semibold text-text-primary">
                        {ritual.label}
                      </h3>
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId((cur) =>
                            cur === ritual.id ? null : ritual.id,
                          )
                        }
                        aria-label={`Options for ${ritual.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                      >
                        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {menuOpen && (
                        <div
                          role="menu"
                          className="absolute right-0 top-8 z-20 w-32 rounded-inner border border-border bg-surface-solid p-1 shadow-lg"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              deleteRitual(ritual.id);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium hover:bg-surface-muted"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="mb-3 text-[11px] text-text-secondary">
                    {checkedCount} of {denominatorDays} days
                  </p>

                  {/* Weekday header */}
                  <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-text-secondary">
                    {WEEKDAY_HEADERS.map((w) => (
                      <span key={w}>{w}</span>
                    ))}
                  </div>

                  {/* Month day squares */}
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: leadingBlanks }).map((_, i) => (
                      <span key={`blank-${i}`} aria-hidden="true" />
                    ))}

                    {Array.from({ length: daysInMonth }, (_, i) => {
                      const dayNum = i + 1;
                      const dateStr = `${viewingMonthPrefix}-${String(
                        dayNum,
                      ).padStart(2, '0')}`;
                      const done = Boolean(
                        ritualLogs[dateStr]?.includes(ritual.id),
                      );
                      const isToday = dateStr === todayStr;

                      return (
                        <button
                          key={dateStr}
                          type="button"
                          onClick={() => toggleRitualForDate(dateStr, ritual.id)}
                          aria-pressed={done}
                          aria-label={`${ritual.label} on ${dateStr}: ${
                            done ? 'completed' : 'not completed'
                          }`}
                          style={
                            done
                              ? {
                                  backgroundColor: palette.fill,
                                  color: '#ffffff',
                                }
                              : undefined
                          }
                          className={`flex aspect-square items-center justify-center rounded-md text-[11px] font-medium tabular-nums transition-colors ${
                            done
                              ? 'shadow-xs'
                              : 'bg-surface-muted/65 text-text-secondary hover:bg-surface-muted hover:text-text-primary'
                          } ${
                            isToday
                              ? 'ring-2 ring-[var(--text-primary)]/50 ring-offset-1 ring-offset-surface-solid'
                              : ''
                          }`}
                        >
                          {dayNum}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}

          {/* New Ritual Card */}
          <form
            onSubmit={handleAdd}
            className="burrow-card flex flex-col justify-between bg-surface-solid p-4"
          >
            <div>
              <div className="mb-3 flex items-center gap-2">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: 'var(--accent-primary-soft)',
                    color: 'var(--cat-focus-text)',
                  }}
                >
                  <PreviewIconComp className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-text-primary">
                  New ritual
                </span>
              </div>

              <label htmlFor="modal-new-ritual" className="sr-only">
                New ritual name
              </label>
              <input
                id="modal-new-ritual"
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. read for 10 minutes"
                className="w-full rounded-inner border border-border bg-bg px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary/60"
              />
              <p className="mt-2 text-[11px] text-text-secondary">
                A matching icon is picked automatically.
              </p>
            </div>

            <button
              type="submit"
              disabled={!newLabel.trim()}
              className="burrow-btn-primary mt-4 w-full py-2 text-xs font-medium disabled:opacity-45"
            >
              Add ritual
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
