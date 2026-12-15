'use client';

import { useState } from 'react';
import { CardArt } from './CardArt';

const references: Record<string, { image: string; source: string; brand: string }> = {
  'premium-metal-nfc-card': {
    image: 'https://kurmah.com/cdn/shop/files/Metal_NFC_Digital_Business_Card_Smart_NFC_QR_for_iPhone_Android.jpg?v=1746355913',
    source: 'https://kurmah.com/products/metal-nfc-digital-business-card-silver', brand: 'Kurmah',
  },
  'google-review-card': {
    image: 'https://www.tapify.in/cdn/shop/files/3_903936d3-c698-471f-8639-0f578093327e.jpg?v=1766639281&width=1214',
    source: 'https://www.tapify.in/products/premium-nfc-google-review-card', brand: 'Tapify',
  },
  'google-review-stand': {
    image: 'https://zappycards.com/cdn/shop/files/Stand-1.png?v=1776620015',
    source: 'https://zappycards.com/products/zappycard-stand-custom', brand: 'ZappyCards',
  },
  'instagram-nfc-card': {
    image: 'https://tapmo.in/cdn/shop/files/tapmo-black-metal-nfc-card-social-media-influencers_jpg.jpg?v=1767442902',
    source: 'https://tapmo.in/products/tapmo-black-metal-nfc-card-for-social-media-influencers-bold-creator-identity-card', brand: 'TapMo',
  },
};

const cardArtwork: Record<string, { file: string; width: number; height: number }> = {
  'classic-nfc-card': { file: 'classic-card', width: 820, height: 517 },
  'black-matte-gold-nfc-card': { file: 'black-gold-card', width: 820, height: 517 },
  'signature-portrait-nfc-card': { file: 'signature-portrait-card', width: 480, height: 777 },
};

export function hasCardArtwork(slug: string) {
  return Object.prototype.hasOwnProperty.call(cardArtwork, slug);
}

function CardPreview({ name, artwork }: { name: string; artwork: (typeof cardArtwork)[string] }) {
  const [showBack, setShowBack] = useState(false);

  return (
    <button
      type="button"
      className="classic-card-preview"
      style={artwork.height > artwork.width ? { maxWidth: 128 } : undefined}
      aria-label={`${name}: showing ${showBack ? 'back' : 'front'}. Flip to ${showBack ? 'front' : 'back'}`}
      onClick={() => setShowBack(current => !current)}
    >
      <span className="classic-card-faces" data-flipped={showBack}>
        <img src={`/images/${artwork.file}-front.webp`} alt="" width={artwork.width} height={artwork.height} />
        <img src={`/images/${artwork.file}-back.webp`} alt="" width={artwork.width} height={artwork.height} />
      </span>
      <span className="classic-card-hint">Tap to see {showBack ? 'front' : 'back'}</span>
    </button>
  );
}

/** Third-party design references are deliberately preview-only, not NFCY product claims. */
export default function ProductReferenceArt({ slug, name, preview }: { slug: string; name: string; preview: boolean }) {
  const [failed, setFailed] = useState(false);
  if (hasCardArtwork(slug)) return <CardPreview name={name} artwork={cardArtwork[slug]} />;
  const ref = references[slug];
  if (!preview || !ref || failed) return <CardArt slug={slug} className="card-svg" />;
  return (
    <figure className="reference-art">
      <img src={ref.image} alt={name + ' — third-party design reference, not actual NFCY product'} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      <figcaption>Reference only · <a href={ref.source} target="_blank" rel="noopener noreferrer">{ref.brand}</a></figcaption>
    </figure>
  );
}
