import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { CATEGORIES, CATEGORY_META } from '../lib/copy';
import { findOverlappingBlocks, isValidTimeRange } from '../lib/time';
import type { Block, Category } from '../store/types';

export interface BlockDraft {
  id?: string;
  date: string;
  start: string;
  end: string;
  title: string;
  category: Category;
  note?: string;
  done?: boolean;
}

interface BlockDialogProps {
  open: boolean;
  draft: BlockDraft | null;
  dayBlocks: Block[];
  onClose: () => void;
  onSave: (draft: BlockDraft) => void;
  onDelete?: (id: string) => void;
}

export function BlockDialog({
  open,
  draft,
  dayBlocks,
  onClose,
  onSave,
  onDelete,
}: BlockDialogProps) {
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');
  const [category, setCategory] = useState<Category>('focus');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !draft) return;
    setTitle(draft.title);
    setStart(draft.start);
    setEnd(draft.end);
    setCategory(draft.category);
    setNote(draft.note ?? '');
    setError('');

    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, draft]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !draft) return null;

  const validRange = isValidTimeRange(start, end);
  const overlaps = validRange
    ? findOverlappingBlocks(
        { id: draft.id, start, end },
        dayBlocks.filter((b) => b.date === draft.date),
      )
    : [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Give this block a short title.');
      titleInputRef.current?.focus();
      return;
    }
    if (!validRange) {
      setError('End time must be after start time (00:00 counts as midnight).');
      return;
    }
    onSave({
      ...draft,
      title: trimmedTitle,
      start,
      end,
      category,
      note: note.trim() ? note.trim() : undefined,
    });
    onClose();
  };

  const isEditing = Boolean(draft.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-[2px] md:items-center md:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="block-dialog-title"
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[20px] border border-border bg-surface-solid p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl md:rounded-[20px]"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="block-dialog-title"
            className="font-serif text-xl font-medium text-text-primary"
          >
            {isEditing ? 'Edit block' : 'Add a block'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close block form"
            className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-muted hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="block-title"
              className="mb-1.5 block text-xs font-medium text-text-secondary"
            >
              Title
            </label>
            <input
              ref={titleInputRef}
              id="block-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Deep work on proposal"
              className="w-full rounded-inner border border-border bg-bg px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label
                htmlFor="block-start"
                className="mb-1.5 block text-xs font-medium text-text-secondary"
              >
                Start
              </label>
              <input
                id="block-start"
                type="time"
                value={start}
                onChange={(e) => {
                  setStart(e.target.value);
                  if (error) setError('');
                }}
                className="w-full min-w-0 rounded-inner border border-border bg-bg px-3 py-2 text-sm text-text-primary"
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="block-end"
                className="mb-1.5 block text-xs font-medium text-text-secondary"
              >
                End
              </label>
              <input
                id="block-end"
                type="time"
                value={end}
                onChange={(e) => {
                  setEnd(e.target.value);
                  if (error) setError('');
                }}
                className="w-full min-w-0 rounded-inner border border-border bg-bg px-3 py-2 text-sm text-text-primary"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-text-secondary">
              Category
            </span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
              {CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setCategory(cat)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      selected
                        ? 'border-transparent'
                        : 'border-border bg-bg text-text-secondary hover:text-text-primary'
                    }`}
                    style={
                      selected
                        ? { backgroundColor: meta.bgVar, color: meta.textVar }
                        : undefined
                    }
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: meta.dotVar }}
                    />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="block-note"
              className="mb-1.5 block text-xs font-medium text-text-secondary"
            >
              Note <span className="font-normal opacity-75">(optional)</span>
            </label>
            <input
              id="block-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Gentle reminder or goal for this block"
              className="w-full rounded-inner border border-border bg-bg px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary/60"
            />
          </div>

          {overlaps.length > 0 && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-inner px-3 py-2 text-xs"
              style={{
                backgroundColor: 'var(--highlight-soft)',
                color: 'var(--text-primary)',
              }}
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                style={{ color: 'var(--highlight)' }}
                aria-hidden="true"
              />
              <span>
                Overlaps with{' '}
                {overlaps
                  .map((b) => `${b.title} (${b.start}–${b.end})`)
                  .join(', ')}
                . You can still save it.
              </span>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}

          <div
            className={`flex items-center gap-2 pt-1 ${
              isEditing && onDelete ? 'justify-between' : 'justify-end'
            }`}
          >
            {isEditing && onDelete && draft.id && (
              <button
                type="button"
                onClick={() => {
                  onDelete(draft.id!);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-inner px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-muted"
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete block
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-inner px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-muted hover:text-text-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="burrow-btn-primary px-5 py-2 text-sm font-medium"
              >
                {isEditing ? 'Save changes' : 'Add to day'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
