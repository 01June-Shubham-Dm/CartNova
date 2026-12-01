'use client';

import React, { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import { PLACEHOLDER_IMAGE } from '@/lib/utils';

interface SafeImageProps extends Omit<ImageProps, 'src'> {
  src: string | null | undefined;
  fallbackSrc?: string;
}

export default function SafeImage({
  src,
  fallbackSrc = PLACEHOLDER_IMAGE,
  alt,
  className,
  ...rest
}: SafeImageProps) {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);

  return (
    <Image
      {...rest}
      src={imgSrc}
      alt={alt || 'CartNova image'}
      className={className}
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
      }}
    />
  );
}
