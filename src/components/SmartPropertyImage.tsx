import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface SmartPropertyImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
}

/**
 * Resilient zero-broken-image component.
 * Renders the verified local architectural photo immediately as the base layer,
 * and seamlessly layers the external HTTPS image on top once loaded—ensuring
 * instant crisp visuals even in offline/restricted preview environments.
 */
export function SmartPropertyImage({
  src,
  fallbackSrc,
  alt,
  className = 'w-full h-full object-cover',
}: SmartPropertyImageProps) {
  const [primaryLoaded, setPrimaryLoaded] = useState(false);
  const [primaryFailed, setPrimaryFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const hasDistinctPrimary = Boolean(src && src !== fallbackSrc);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0F172A]">
      {!fallbackFailed ? (
        <img
          src={fallbackSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFallbackFailed(true)}
          className={`${className} transition-transform duration-500`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] via-slate-800 to-slate-900 text-slate-300 p-4 text-center">
          <Building2 className="w-8 h-8 text-[#D97706] mb-2" aria-hidden="true" />
          <span className="text-xs font-medium tracking-wide text-slate-200 line-clamp-2">
            {alt}
          </span>
        </div>
      )}

      {hasDistinctPrimary && !primaryFailed && (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onLoad={() => setPrimaryLoaded(true)}
          onError={() => setPrimaryFailed(true)}
          className={`${className} absolute inset-0 transition-opacity duration-300 ${
            primaryLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
