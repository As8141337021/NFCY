export const cardArtwork: Record<string, { file: string; width: number; height: number }> = {
  'classic-nfc-card': { file: 'classic', width: 738, height: 468 },
  'black-matte-gold-nfc-card': { file: 'black-gold', width: 738, height: 468 },
  'signature-portrait-nfc-card': { file: 'signature', width: 480, height: 770 },
  'premium-metal-nfc-card': { file: 'metal', width: 738, height: 468 },
  'google-review-card': { file: 'google-review', width: 460, height: 729 },
};

export function hasCardArtwork(slug: string) {
  return slug === 'google-review-stand' || Object.prototype.hasOwnProperty.call(cardArtwork, slug);
}

const businessCardSlugs = new Set([
  'classic-nfc-card',
  'black-matte-gold-nfc-card',
  'signature-portrait-nfc-card',
  'premium-metal-nfc-card',
]);

const businessCardFeatures = [
  'NFC chip and QR backup',
  'Full digital profile',
  'Save contact in one tap',
  'WhatsApp, socials, and website',
  'Google Maps directions',
  'Tap and click analytics',
  'Up to 35 seconds of product or company video',
  'Two-way contact exchange',
  'See the organization you’ve joined',
];

export function cardFeatures(slug: string, savedFeatures: string[]) {
  return businessCardSlugs.has(slug) ? businessCardFeatures : savedFeatures.slice(0, 6);
}
