import React from 'react';

/**
 * Strict Avatar Rule:
 * Renders ONLY the two custom-designed, modest Islamic-themed SVG dummy avatars:
 * - 'boy': Modest Islamic boy character with embroidered Kufi/Taqiyah cap & modest collar
 * - 'girl': Modest Islamic girl character with layered Emerald & Royal Gold Hijab
 */
const IslamicAvatar = ({ type = 'boy', size = 48, className = '' }) => {
  const safeType = type === 'girl' ? 'girl' : 'boy';

  if (safeType === 'girl') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`rounded-full shrink-0 ${className}`}
        aria-label="Modest Islamic Girl Avatar"
      >
        <defs>
          <linearGradient id="girlBg" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#064E3B" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id="hijabMain" x1="20" y1="15" x2="100" y2="115" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FAF8F5" />
            <stop offset="100%" stopColor="#E6DFD1" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="58" fill="url(#girlBg)" stroke="#D4AF37" strokeWidth="3" />
        {/* Subtle star accent */}
        <circle cx="24" cy="28" r="2" fill="#D4AF37" fillOpacity="0.6" />
        <circle cx="96" cy="30" r="2" fill="#D4AF37" fillOpacity="0.6" />

        {/* Hijab outer drape */}
        <path
          d="M25 98C25 58 34 23 60 23C86 23 95 58 95 98C95 108 82 115 60 115C38 115 25 108 25 98Z"
          fill="url(#hijabMain)"
        />
        {/* Royal Gold Hijab trim */}
        <path
          d="M37 47C37 33 47 26 60 26C73 26 83 33 83 47"
          stroke="#D4AF37"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Modest under-scarf */}
        <path d="M36 53C38 35 48 30 60 30C72 30 82 35 84 53C74 44 46 44 36 53Z" fill="#064E3B" />
        {/* Face */}
        <ellipse cx="60" cy="59" rx="20" ry="22" fill="#F4C7A1" />
        {/* Warm eyes & gentle smile */}
        <circle cx="52" cy="57" r="2.3" fill="#1E293B" />
        <circle cx="68" cy="57" r="2.3" fill="#1E293B" />
        <path d="M49 52C51 50.5 54 50.5 55.5 51.5" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M64.5 51.5C66 50.5 69 50.5 71 52" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M54 67C56.5 70 63.5 70 66 67" stroke="#9A5B44" strokeWidth="2" strokeLinecap="round" />
        {/* Hijab chin wrap & modest neckline */}
        <path
          d="M36 67C41 79 49 85 60 85C71 85 79 79 84 67C89 82 91 96 87 109C79 114 70 116 60 116C50 116 41 114 33 109C29 96 31 82 36 67Z"
          fill="#FAF8F5"
        />
        <path
          d="M40 81C47 89 53 92 60 92C67 92 73 89 80 81"
          stroke="#D4AF37"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`rounded-full shrink-0 ${className}`}
      aria-label="Modest Islamic Boy Avatar"
    >
      <defs>
        <linearGradient id="boyBg" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#064E3B" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="58" fill="url(#boyBg)" stroke="#D4AF37" strokeWidth="3" />
      <circle cx="24" cy="28" r="2" fill="#D4AF37" fillOpacity="0.6" />
      <circle cx="96" cy="30" r="2" fill="#D4AF37" fillOpacity="0.6" />

      {/* Modest Thobe / Jubbah shoulders */}
      <path
        d="M24 109C27 89 41 81 60 81C79 81 93 89 96 109C86 115 73 118 60 118C47 118 34 115 24 109Z"
        fill="#FAF8F5"
      />
      {/* Emerald & Gold collar */}
      <path d="M47 82L60 95L73 82" stroke="#064E3B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 95V115" stroke="#D4AF37" strokeWidth="2.2" strokeLinecap="round" />

      {/* Neck & Ears */}
      <rect x="52" y="72" width="16" height="14" rx="6" fill="#EBB991" />
      <circle cx="38" cy="59" r="5" fill="#EBB991" />
      <circle cx="82" cy="59" r="5" fill="#EBB991" />

      {/* Face */}
      <ellipse cx="60" cy="57" rx="21" ry="23" fill="#F4C7A1" />
      {/* Hair peek */}
      <path d="M39 48C42 40 78 40 81 48" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />

      {/* Traditional Kufi / Taqiyah cap */}
      <path
        d="M38 44C38 28 47 21 60 21C73 21 82 28 82 44H38Z"
        fill="#FAF8F5"
        stroke="#D4AF37"
        strokeWidth="2"
      />
      {/* Gold geometric cap band */}
      <path d="M40 40H80" stroke="#D4AF37" strokeWidth="2.5" strokeDasharray="4 3" />

      {/* Eyes & friendly smile */}
      <circle cx="52" cy="56" r="2.4" fill="#1E293B" />
      <circle cx="68" cy="56" r="2.4" fill="#1E293B" />
      <path d="M48.5 50.5C51 49 54 49 56 50.5" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M64 50.5C66 49 69 49 71.5 50.5" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M53.5 66C56.5 69.5 63.5 69.5 66.5 66" stroke="#9A5B44" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};

export default IslamicAvatar;
