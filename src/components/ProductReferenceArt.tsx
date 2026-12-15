'use client';

import { useState } from 'react';
import { CardArt } from './CardArt';

const references: Record<string, { image: string; source: string; brand: string }> = {
  'black-matte-gold-nfc-card': {
    image: 'https://ymfoymirytpwwiojwrih.supabase.co/storage/v1/object/public/product-images/kmwe5kule1i.webp',
    source: 'https://linkology.in/products/linkology-black-nfc-metal-card', brand: 'Linkology',
  },
  'signature-portrait-nfc-card': {
    image: 'https://kurmah.com/cdn/shop/files/4_cf9743e5-d5ef-4f05-be39-0392f8442779.png?v=1746356137',
    source: 'https://kurmah.com/products/pvc-nfc-business-card-india-digital-business-card', brand: 'Kurmah',
  },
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

function ClassicCardPreview({ name }: { name: string }) {
  const [showBack, setShowBack] = useState(false);

  return (
    <button
      type="button"
      className="classic-card-preview"
      aria-label={`${name}: showing ${showBack ? 'back' : 'front'}. Flip to ${showBack ? 'front' : 'back'}`}
      onClick={() => setShowBack(current => !current)}
    >
      <span className="classic-card-faces" data-flipped={showBack}>
        <img src="/images/classic-card-front.webp" alt="" width={820} height={517} />
        <img src="/images/classic-card-back.webp" alt="" width={820} height={517} />
      </span>
      <span className="classic-card-hint">Tap to see {showBack ? 'front' : 'back'}</span>
    </button>
  );
}

/** Third-party design references are deliberately preview-only, not NFCY product claims. */
export default function ProductReferenceArt({ slug, name, preview }: { slug: string; name: string; preview: boolean }) {
  const [failed, setFailed] = useState(false);
  if (slug === 'classic-nfc-card') return <ClassicCardPreview name={name} />;
  const ref = references[slug];
  if (!preview || !ref || failed) return <CardArt slug={slug} className="card-svg" />;
  return (
    <figure className="reference-art">
      <img src={ref.image} alt={name + ' — third-party design reference, not actual NFCY product'} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      <figcaption>Reference only · <a href={ref.source} target="_blank" rel="noopener noreferrer">{ref.brand}</a></figcaption>
    </figure>
  );
}
