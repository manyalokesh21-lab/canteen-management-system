import { useState } from 'react';
import { CakeSlice, Coffee, Croissant, UtensilsCrossed, Flame } from 'lucide-react';
import type { Category } from '../types/canteen';
import { CATEGORY_LABELS } from '../types/canteen';

interface DishImageProps {
  src?: string;
  alt: string;
  category: Category;
  className?: string;
}

const CATEGORY_ICON = {
  BREAKFAST: Croissant,
  MAINS: UtensilsCrossed,
  SNACKS: Flame,
  BEVERAGES: Coffee,
  DESSERTS: CakeSlice,
};

const CATEGORY_TONE: Record<Category, string> = {
  BREAKFAST: 'from-[#F1F4F0] to-[#E5ECE6] text-[#2F4B3E]',
  MAINS: 'from-[#EFF2F1] to-[#DFE6E3] text-[#1D352B]',
  SNACKS: 'from-[#F4F2EE] to-[#EAE5DC] text-[#57422A]',
  BEVERAGES: 'from-[#EFF2F4] to-[#E0E7EB] text-[#27404E]',
  DESSERTS: 'from-[#F4F0F0] to-[#E8DFE0] text-[#583339]',
};

export function DishImage({ src, alt, category, className = '' }: DishImageProps) {
  const [failed, setFailed] = useState(false);
  const Icon = CATEGORY_ICON[category] ?? UtensilsCrossed;

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${CATEGORY_TONE[category]} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="h-7 w-7 opacity-65 stroke-[1.6]" aria-hidden="true" />
        <span className="mt-2 text-xs font-medium tracking-wide opacity-75">
          {CATEGORY_LABELS[category]}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
