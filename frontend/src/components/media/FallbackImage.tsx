import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import { createFallbackImageUrl } from '@/data/mockImages';

export interface FallbackImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export function FallbackImage({
  src,
  alt = '',
  fallbackTitle,
  fallbackSubtitle,
  onError,
  ...rest
}: FallbackImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [src]);

  const useFallback = !src || failedSrc === src;
  const resolvedSrc = useFallback
    ? createFallbackImageUrl(fallbackTitle ?? alt, fallbackSubtitle)
    : src;

  return (
    <img
      {...rest}
      src={resolvedSrc}
      alt={alt}
      onError={(event) => {
        if (!useFallback && src) {
          setFailedSrc(src);
        }
        onError?.(event);
      }}
    />
  );
}
