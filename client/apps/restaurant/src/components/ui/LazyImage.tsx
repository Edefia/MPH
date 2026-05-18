import { useState, useCallback } from 'react';
import './LazyImage.css';

interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapClassName?: string;
  fallbackSrc?: string;
  loading?: 'lazy' | 'eager';
  onClick?: () => void;
  style?: React.CSSProperties;
}

const DEFAULT_FALLBACK =
  'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129140/metro-plus/restaurant/migrated/xooatxijktallbyyrefs.jpg';

export default function LazyImage({
  src,
  alt,
  className = '',
  wrapClassName = '',
  fallbackSrc = DEFAULT_FALLBACK,
  loading = 'lazy',
  onClick,
  style,
}: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);

  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);

  const handleError = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      const target = e.target as HTMLImageElement;
      if (target.src !== fallbackSrc) {
        target.src = fallbackSrc;
      }
      setLoaded(true);
    },
    [fallbackSrc]
  );

  return (
    <div className={`lazy-img ${wrapClassName}`} onClick={onClick} style={style}>
      <div
        className={`lazy-img__placeholder ${loaded ? 'lazy-img__placeholder--hidden' : ''}`}
      />
      <img
        src={src}
        alt={alt}
        className={`lazy-img__image ${loaded ? 'lazy-img__image--loaded' : ''} ${className}`}
        loading={loading}
        onLoad={handleLoad}
        onError={handleError}
      />
    </div>
  );
}
