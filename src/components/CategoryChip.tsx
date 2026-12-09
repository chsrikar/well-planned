import { CATEGORY_META } from '../lib/copy';
import type { Category } from '../store/types';

interface CategoryChipProps {
  category: Category;
  size?: 'sm' | 'md';
}

export function CategoryChip({ category, size = 'sm' }: CategoryChipProps) {
  const meta = CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      }`}
      style={{
        backgroundColor: meta.bgVar,
        color: meta.textVar,
      }}
    >
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: meta.dotVar }}
      />
      {meta.label}
    </span>
  );
}
