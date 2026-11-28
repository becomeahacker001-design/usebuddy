import React, { useEffect, useState } from 'react';
import {
  CATEGORY_FALLBACK_IMAGES,
  ItemCategory,
  LEGACY_SVG_IMAGE_MAP,
} from '../types';

interface ToolVisualProps {
  imageKey: string;
  title: string;
  category: ItemCategory;
  itemId?: string;
  className?: string;
}

const FOCAL_POSITIONS = [
  'object-center',
  'object-[40%_45%]',
  'object-[60%_45%]',
  'object-[50%_35%]',
  'object-[50%_65%]',
];

function getFocalClass(itemId?: string): string {
  if (!itemId) return 'object-center';
  let sum = 0;
  for (let i = 0; i < itemId.length; i++) {
    sum += itemId.charCodeAt(i);
  }
  return FOCAL_POSITIONS[sum % FOCAL_POSITIONS.length];
}

export function resolveVisualImageSrc(
  imageKey: string | undefined,
  category: ItemCategory
): string {
  const fallback = CATEGORY_FALLBACK_IMAGES[category] || CATEGORY_FALLBACK_IMAGES['Cameras & Audio'];
  if (!imageKey || !imageKey.trim()) {
    return fallback;
  }
  const trimmed = imageKey.trim();
  if (trimmed.startsWith('svg:')) {
    return LEGACY_SVG_IMAGE_MAP[trimmed] || fallback;
  }
  return trimmed;
}

export const ToolVisual: React.FC<ToolVisualProps> = ({
  imageKey,
  title,
  category,
  itemId,
  className = '',
}) => {
  const fallbackSrc =
    CATEGORY_FALLBACK_IMAGES[category] || CATEGORY_FALLBACK_IMAGES['Cameras & Audio'];
  const initialSrc = resolveVisualImageSrc(imageKey, category);

  const [imgSrc, setImgSrc] = useState<string>(initialSrc);
  const [fallbackExhausted, setFallbackExhausted] = useState(false);

  useEffect(() => {
    setImgSrc(resolveVisualImageSrc(imageKey, category));
    setFallbackExhausted(false);
  }, [imageKey, category]);

  const handleImageError = () => {
    if (imgSrc !== fallbackSrc) {
      setImgSrc(fallbackSrc);
    } else {
      setFallbackExhausted(true);
    }
  };

  if (fallbackExhausted) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200 flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <span className="text-xs font-semibold text-slate-700 line-clamp-2">{title}</span>
        <span className="text-[11px] text-slate-500 mt-1">{category}</span>
      </div>
    );
  }

  return (
    <div className={`w-full h-full overflow-hidden bg-slate-100 ${className}`}>
      <img
        src={imgSrc}
        alt={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={handleImageError}
        className={`w-full h-full object-cover ${getFocalClass(itemId)}`}
      />
    </div>
  );
};
