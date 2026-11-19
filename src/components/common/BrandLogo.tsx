import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';

export const KAUSHALYA_LOGO_URL = 'https://res.cloudinary.com/dr59elrhw/image/upload/v1794634835/kessknblaoupdmy9wqgv.png';
export const KAUSHALYA_BRAND_EMBLEM = '/brand/kaushalya-emblem.png';
export const KAUSHALYA_BRAND_BADGE = '/brand/kaushalya-badge.png';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  className?: string;
  onClick?: () => void;
  inverseText?: boolean; // For dark backgrounds like footer
  variant?: 'badge' | 'emblem'; // 'badge' wraps emblem in Neo-Brutalist card; 'emblem' shows the 3D mark directly
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showTagline = true,
  className = '',
  onClick,
  inverseText = false,
  variant = 'badge',
}) => {
  const [imgError, setImgError] = useState(false);

  const dimensions = {
    sm: {
      box: 'w-8 h-8 sm:w-9 sm:h-9',
      img: 'w-7 h-7 sm:w-8 sm:h-8',
      name: 'text-base sm:text-lg',
      tagline: 'text-[7px] sm:text-[8px] tracking-[0.14em]',
      gap: 'gap-2 sm:gap-2.5',
    },
    md: {
      box: 'w-10 h-10 sm:w-11 sm:h-11',
      img: 'w-8 h-8 sm:w-9 sm:h-9',
      name: 'text-lg sm:text-xl lg:text-[22px]',
      tagline: 'text-[8px] sm:text-[9px] lg:text-[9.5px] tracking-[0.16em]',
      gap: 'gap-2.5 sm:gap-3',
    },
    lg: {
      box: 'w-13 h-13 sm:w-14 sm:h-14',
      img: 'w-11 h-11 sm:w-12 sm:h-12',
      name: 'text-2xl sm:text-3xl',
      tagline: 'text-[9.5px] sm:text-[11px] tracking-[0.18em]',
      gap: 'gap-3 sm:gap-3.5',
    },
    xl: {
      box: 'w-18 h-18 sm:w-20 sm:h-20',
      img: 'w-15 h-15 sm:w-17 sm:h-17',
      name: 'text-3xl sm:text-4xl',
      tagline: 'text-[11px] sm:text-[12px] tracking-[0.2em]',
      gap: 'gap-3.5 sm:gap-4',
    },
  }[size];

  const content = (
    <div className={`flex items-center ${dimensions.gap} shrink-0 select-none ${className}`}>
      {/* 3D Kaushalya Emblem Icon */}
      {variant === 'badge' ? (
        <div
          className={`${dimensions.box} ${
            inverseText
              ? 'bg-white border-2 border-white shadow-[2px_2px_0px_0px_#F4511E]'
              : 'bg-white border-2 border-[#101D32] shadow-[2px_2px_0px_0px_#101D32]'
          } rounded-xl flex items-center justify-center p-0.5 shrink-0 transition-transform group-hover:scale-105 overflow-hidden`}
        >
          {!imgError ? (
            <img
              src={KAUSHALYA_BRAND_EMBLEM}
              alt="Kaushalya Brand Mark"
              className="w-full h-full object-contain pointer-events-none select-none"
              loading="eager"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full bg-[#F4511E] rounded-lg flex items-center justify-center text-white">
              <GraduationCap className="w-5 h-5 text-white stroke-[2.2]" />
            </div>
          )}
        </div>
      ) : (
        <div className={`${dimensions.box} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}>
          {!imgError ? (
            <img
              src={KAUSHALYA_BRAND_EMBLEM}
              alt="Kaushalya Brand Mark"
              className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_2px_4px_rgba(16,29,50,0.2)]"
              loading="eager"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full bg-[#F4511E] rounded-xl flex items-center justify-center text-white border-2 border-[#101D32]">
              <GraduationCap className="w-5 h-5 text-white stroke-[2.2]" />
            </div>
          )}
        </div>
      )}

      {/* Brand Typography */}
      <div className="flex flex-col justify-center text-left shrink-0">
        <span
          className={`font-heading font-extrabold ${dimensions.name} tracking-tight leading-none whitespace-nowrap ${
            inverseText ? 'text-white' : 'text-[#101D32]'
          }`}
        >
          Kaushalya
        </span>
        {showTagline && (
          <span
            className={`font-sans font-bold uppercase leading-none mt-1 sm:mt-1.5 ${dimensions.tagline} whitespace-nowrap ${
              inverseText ? 'text-[#FFD6B0]' : 'text-[#F4511E]'
            }`}
          >
            LEARN. BUILD. GROW.
          </span>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex items-center text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4511E] rounded-xl group transition-transform active:scale-95 cursor-pointer shrink-0"
        aria-label="Kaushalya Brand Home"
      >
        {content}
      </button>
    );
  }

  return content;
};
