import { useState, type FormEvent } from 'react';
import { format, parseISO } from 'date-fns';
import {
  Check,
  CheckSquare,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Note, NoteTint } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';

const TINT_META: Record<
  NoteTint,
  { label: string; bg: string; dot: string }
> = {
  neutral: {
    label: 'Paper',
    bg: 'var(--surface-solid)',
    dot: 'var(--border)',
  },
  sage: {
    label: 'Sage',
    bg: 'var(--cat-focus-bg)',
    dot: 'var(--cat-focus)',
  },
  lavender: {
    label: 'Lavender',
    bg: 'var(--cat-meeting-bg)',
    dot: 'var(--cat-meeting)',
  },
  amber: {
    label: 'Amber',
    bg: 'var(--cat-personal-bg)',
    dot: 'var(--cat-personal)',
  },
};

const TINTS: readonly NoteTint[] = ['neutral', 'sage', 'lavender', 'amber'];

export function NotesView() {
  const notes = useBurrowStore((s) => s.notes);
  const addNote = useBurrowStore((s) => s.addNote);
  const updateNote = useBurrowStore((s) => s.updateNote);
  const deleteNote = useBurrowStore((s) => s.deleteNote);
  const toggleNotePin = useBurrowStore((s) => s.toggleNotePin);
  const addTask = useBurrowStore((s) => s.addTask);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tint, setTint] = useState<NoteTint>('neutral');
  const [pinned, setPinned] = useState(false);
  const [filter, setFilter] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim() && !title.trim()) return;
    addNote({ title, body, tint, pinned });
    setTitle('');
    setBody('');
    setTint('neutral');
    setPinned(false);
  };

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setEditTitle(note.title ?? '');
    setEditBody(note.body);
  };

  const saveEdit = (id: string) => {
    if (!editBody.trim() && !editTitle.trim()) return;
    updateNote(id, {
      title: editTitle.trim() || undefined,
      body: editBody.trim(),
    });
    setEditingId(null);
  };

  const handleTurnIntoTask = (note: Note) => {
    const taskTitle = (note.title || note.body).split('\n')[0]?.slice(0, 80) ?? '';
    if (!taskTitle) return;
    addTask(taskTitle);
    setNotice(`Added "${taskTitle}" to Tasks.`);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const q = filter.trim().toLowerCase();
  const sortedNotes = [...notes]
    .filter(
      (n) =>
        !q ||
        n.body.toLowerCase().includes(q) ||
        (n.title && n.title.toLowerCase().includes(q)),
    )
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  return (
    <section aria-label="Notes for random thoughts" className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-text-secondary">
            A quiet place for random thoughts
          </p>
          <h1 className="font-serif text-2xl font-medium text-text-primary sm:text-3xl">
            Your <strong className="font-semibold">notes</strong>
          </h1>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <label htmlFor="notes-filter" className="sr-only">
            Filter notes
          </label>
          <input
            id="notes-filter"
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter thoughts..."
            className="w-full rounded-inner border border-border bg-surface-solid py-1.5 pl-8 pr-3 text-xs text-text-primary placeholder:text-text-secondary/60"
          />
        </div>
      </div>

      {/* Quick Thought Composer */}
      <form
        onSubmit={handleSubmit}
        className="burrow-card p-4 sm:p-5"
        style={{ backgroundColor: TINT_META[tint].bg }}
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)"
          aria-label="Note title"
          className="mb-2 w-full bg-transparent text-sm font-semibold text-text-primary placeholder:font-normal placeholder:text-text-secondary/65 focus:outline-none"
        />
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Jot down a random thought, half-formed idea, or gentle reminder..."
          aria-label="Note content"
          className="w-full resize-none bg-transparent text-sm leading-relaxed text-text-primary placeholder:text-text-secondary/65 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Note tint">
              {TINTS.map((t) => {
                const selected = tint === t;
                return (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={TINT_META[t].label}
                    onClick={() => setTint(t)}
                    className={`h-5 w-5 rounded-full border transition-transform ${
                      selected ? 'scale-110 ring-2 ring-[var(--accent-primary)] ring-offset-1' : 'border-border'
                    }`}
                    style={{ backgroundColor: TINT_META[t].dot }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPinned((p) => !p)}
              aria-pressed={pinned}
              aria-label={pinned ? 'Unpin new note' : 'Pin new note'}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
                pinned
                  ? 'bg-surface-muted text-text-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              {pinned ? 'Pinned' : 'Pin'}
            </button>
          </div>

          <button
            type="submit"
            disabled={!body.trim() && !title.trim()}
            className="burrow-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Save note
          </button>
        </div>
      </form>

      {notice && (
        <p role="status" className="text-xs font-medium text-text-secondary">
          {notice}
        </p>
      )}

      {/* Notes Grid */}
      {sortedNotes.length === 0 ? (
        <div className="burrow-card px-5 py-10 text-center">
          <p className="text-sm text-text-secondary">
            {notes.length === 0
              ? 'No notes yet. Leave a loose thought here whenever one pops up.'
              : 'No notes match that search.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedNotes.map((note) => {
            const meta = TINT_META[note.tint ?? 'neutral'];
            const isEditing = editingId === note.id;

            return (
              <article
                key={note.id}
                className="burrow-card flex flex-col justify-between gap-3 p-4 sm:p-5"
                style={{ backgroundColor: meta.bg }}
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Title (optional)"
                      className="w-full rounded-lg border border-border bg-bg/70 px-2.5 py-1 text-sm font-semibold text-text-primary"
                    />
                    <textarea
                      rows={4}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      className="w-full resize-none rounded-lg border border-border bg-bg/70 px-2.5 py-1.5 text-sm leading-relaxed text-text-primary"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-text-secondary hover:bg-surface-muted"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(note.id)}
                        className="burrow-btn-primary inline-flex items-center gap-1 px-3 py-1 text-xs font-medium"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        {note.title ? (
                          <h2 className="font-serif text-base font-medium text-text-primary">
                            {note.title}
                          </h2>
                        ) : (
                          <span className="text-[11px] text-text-secondary">
                            {format(parseISO(note.updatedAt), 'MMM d · HH:mm')}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleNotePin(note.id)}
                          aria-pressed={Boolean(note.pinned)}
                          aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                          className={`rounded-lg p-1 transition-colors ${
                            note.pinned
                              ? 'text-[var(--accent-primary)]'
                              : 'text-text-secondary opacity-60 hover:opacity-100'
                          }`}
                        >
                          <Pin
                            className="h-3.5 w-3.5"
                            fill={note.pinned ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      {note.body && (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-primary/90">
                          {note.body}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-xs text-text-secondary">
                      <span className="text-[11px]">
                        {format(parseISO(note.updatedAt), 'MMM d · HH:mm')}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleTurnIntoTask(note)}
                          aria-label="Turn note into a task"
                          title="Send to Tasks"
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                        >
                          <CheckSquare className="h-3 w-3" aria-hidden="true" />
                          Task
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(note)}
                          aria-label="Edit note"
                          className="rounded-lg p-1 text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNote(note.id)}
                          aria-label="Delete note"
                          className="rounded-lg p-1 text-text-secondary hover:bg-surface-muted hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
