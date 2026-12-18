'use client';

import { useState } from 'react';
import { cardArtwork } from '@/lib/card-artwork';
import { CardArt } from './CardArt';

const references: Record<string, { image: string; source: string; brand: string }> = {
};

function CardPreview({ name, artwork }: { name: string; artwork: (typeof cardArtwork)[string] }) {
  const [showBack, setShowBack] = useState(false);

  return (
    <button
      type="button"
      className="classic-card-preview"
      style={artwork.height > artwork.width ? { maxWidth: 128, marginInline: 'auto' } : undefined}
      aria-label={`${name}: showing ${showBack ? 'back' : 'front'}. Flip to ${showBack ? 'front' : 'back'}`}
      onClick={() => setShowBack(current => !current)}
    >
      <span className="classic-card-faces" data-flipped={showBack}>
        <img src={`/images/kagzi/${artwork.file}-front.webp`} alt="" width={artwork.width} height={artwork.height} loading="lazy" decoding="async" />
        <img src={`/images/kagzi/${artwork.file}-back.webp`} alt="" width={artwork.width} height={artwork.height} loading="lazy" decoding="async" />
      </span>
      <span className="classic-card-hint">{artwork.file === 'metal' ? 'Rose Gold preview · ' : ''}Tap to see {showBack ? 'front' : 'back'}</span>
    </button>
  );
}

/** Third-party design references are deliberately preview-only, not Kagzi product claims. */
export default function ProductReferenceArt({ slug, name, preview }: { slug: string; name: string; preview: boolean }) {
  const [failed, setFailed] = useState(false);
  if (slug === 'google-review-stand') {
    return (
      <img
        src="/images/kagzi/google-review-stand-cutout.webp"
        alt="Front view of the Kagzi Google Review Stand"
        width={900}
        height={506}
        loading="lazy"
        style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 14 }}
      />
    );
  }
  const artwork = Object.prototype.hasOwnProperty.call(cardArtwork, slug) ? cardArtwork[slug] : undefined;
  if (artwork) return <CardPreview name={name} artwork={artwork} />;
  const ref = references[slug];
  if (!preview || !ref || failed) return <CardArt slug={slug} className="card-svg" />;
  return (
    <figure className="reference-art">
      <img src={ref.image} alt={name + ' — third-party design reference, not actual Kagzi product'} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      <figcaption>Reference only · <a href={ref.source} target="_blank" rel="noopener noreferrer">{ref.brand}</a></figcaption>
    </figure>
  );
}
