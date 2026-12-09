import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  NotebookPen,
  Sunrise,
} from 'lucide-react';
import { useBurrowStore } from '../store/useBurrowStore';
import type { ActiveTab } from '../store/types';

const NAV_ITEMS: readonly {
  id: ActiveTab;
  label: string;
  icon: typeof Sunrise;
}[] = [
  { id: 'today', label: 'Today', icon: Sunrise },
  { id: 'week', label: 'Week', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'notes', label: 'Notes', icon: NotebookPen },
];

export function BottomTabBar() {
  const activeTab = useBurrowStore((s) => s.activeTab);
  const setActiveTab = useBurrowStore((s) => s.setActiveTab);
  const tasks = useBurrowStore((s) => s.tasks);

  const openTaskCount = tasks.filter((t) => !t.done).length;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface-solid/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-inner py-1.5 text-[11px] font-medium transition-colors duration-150 ${
                active ? 'text-text-primary' : 'text-text-secondary'
              }`}
              style={
                active
                  ? { backgroundColor: 'var(--accent-primary-soft)' }
                  : undefined
              }
            >
              <div className="relative">
                <Icon
                  className="h-4 w-4"
                  style={active ? { color: 'var(--accent-primary)' } : undefined}
                  aria-hidden="true"
                />
                {id === 'tasks' && openTaskCount > 0 && (
                  <span
                    className="absolute -right-3 -top-1.5 rounded-full px-1 text-[9px] font-bold leading-tight text-white"
                    style={{ backgroundColor: 'var(--accent-primary-btn)' }}
                  >
                    {openTaskCount}
                  </span>
                )}
              </div>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
