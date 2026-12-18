export const cardArtwork: Record<string, { file: string; width: number; height: number }> = {
  'classic-nfc-card': { file: 'classic', width: 738, height: 468 },
  'black-matte-gold-nfc-card': { file: 'black-gold', width: 738, height: 468 },
  'signature-portrait-nfc-card': { file: 'signature', width: 480, height: 770 },
  'premium-metal-nfc-card': { file: 'metal', width: 738, height: 468 },
  'google-review-card': { file: 'google-review', width: 460, height: 729 },
};

export function hasCardArtwork(slug: string) {
  return Object.prototype.hasOwnProperty.call(cardArtwork, slug);
}
