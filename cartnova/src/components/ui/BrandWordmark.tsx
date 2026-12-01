import React from 'react';

interface BrandWordmarkProps {
  variant?: 'light' | 'dark';
  suffix?: string;
  className?: string;
}

/** Brand wordmark matching the CART NOVA logo typography and ocean-navy gradient. */
export default function BrandWordmark({
  variant = 'light',
  suffix,
  className = 'text-lg',
}: BrandWordmarkProps) {
  const cartColor = variant === 'dark' ? 'text-slate-100' : 'text-[#021331]';
  const novaGradient =
    variant === 'dark'
      ? 'from-sky-400 to-teal-300'
      : 'from-[#0d2853] via-[#0284c7] to-[#14b8a6]';

  return (
    <span className={`inline-flex items-baseline gap-[0.28em] tracking-tight ${className}`}>
      <span className={`font-normal tracking-[0.06em] ${cartColor}`}>CART</span>
      <span
        className={`font-extrabold tracking-[0.02em] bg-gradient-to-r ${novaGradient} bg-clip-text text-transparent`}
      >
        NOVA
      </span>
      {suffix && (
        <span className={`ml-0.5 font-semibold tracking-normal ${cartColor}`}>{suffix}</span>
      )}
    </span>
  );
}
