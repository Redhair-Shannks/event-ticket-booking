import {
  Drama,
  Laugh,
  Music,
  PartyPopper,
  Presentation,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '../api/types';

export interface CategoryStyle {
  label: string;
  icon: LucideIcon;
  /** Background of the card's poster area. */
  poster: string;
  /** Small pill / chip colours. */
  chip: string;
}

/** Visual identity for each category (class names are listed in full for Tailwind). */
export const CATEGORY_STYLES: Record<Category, CategoryStyle> = {
  concert: {
    label: 'Concert',
    icon: Music,
    poster: 'from-fuchsia-600 via-purple-700 to-indigo-900',
    chip: 'bg-fuchsia-500/15 text-fuchsia-200 ring-fuchsia-400/30',
  },
  conference: {
    label: 'Conference',
    icon: Presentation,
    poster: 'from-sky-500 via-blue-700 to-indigo-900',
    chip: 'bg-sky-500/15 text-sky-200 ring-sky-400/30',
  },
  sports: {
    label: 'Sports',
    icon: Trophy,
    poster: 'from-emerald-500 via-teal-700 to-slate-900',
    chip: 'bg-emerald-500/15 text-emerald-200 ring-emerald-400/30',
  },
  theatre: {
    label: 'Theatre',
    icon: Drama,
    poster: 'from-amber-500 via-orange-700 to-rose-900',
    chip: 'bg-amber-500/15 text-amber-200 ring-amber-400/30',
  },
  comedy: {
    label: 'Comedy',
    icon: Laugh,
    poster: 'from-rose-500 via-pink-700 to-purple-900',
    chip: 'bg-rose-500/15 text-rose-200 ring-rose-400/30',
  },
  festival: {
    label: 'Festival',
    icon: PartyPopper,
    poster: 'from-violet-500 via-fuchsia-700 to-orange-800',
    chip: 'bg-violet-500/15 text-violet-200 ring-violet-400/30',
  },
};
