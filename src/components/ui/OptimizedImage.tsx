'use client';

import React, { useState } from 'react';
import {
  buildCloudinarySrcSet,
  buildCloudinaryUrl,
  type MediaTransformPreset,
} from '@/lib/cloudinaryMedia';

interface OptimizedImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> {
  src: string | null | undefined;
  alt: string;
  preset?: MediaTransformPreset;
  fallback?: React.ReactNode;
  priority?: boolean;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  preset = 'product_card',
  fallback = null,
  priority = false,
  sizes,
  className,
  onError,
  ...rest
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src && failedSrc === src);

  if (!src || failed) {
    return <>{fallback}</>;
  }

  const optimizedSrc = buildCloudinaryUrl(src, preset);
  const srcSet = buildCloudinarySrcSet(src, preset);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={optimizedSrc}
      srcSet={srcSet}
      sizes={srcSet ? sizes || '(max-width: 768px) 100vw, 50vw' : undefined}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
      onError={(e) => {
        setFailedSrc(src);
        onError?.(e);
      }}
      {...rest}
    />
  );
};

export default OptimizedImage;
