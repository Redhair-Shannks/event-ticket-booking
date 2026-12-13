import type { Category } from '../api/types';
import { cn } from '../lib/cn';
import { CATEGORY_STYLES } from '../lib/categories';

export function CategoryBadge({ category }: { category: Category }) {
  const style = CATEGORY_STYLES[category];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        style.chip,
      )}
    >
      <style.icon aria-hidden className="size-3" />
      {style.label}
    </span>
  );
}
