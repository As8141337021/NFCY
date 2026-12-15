export const cardArtwork: Record<string, { file: string; width: number; height: number }> = {
  'classic-nfc-card': { file: 'classic-card', width: 820, height: 517 },
  'black-matte-gold-nfc-card': { file: 'black-gold-card', width: 820, height: 517 },
  'signature-portrait-nfc-card': { file: 'signature-portrait-card', width: 480, height: 777 },
};

export function hasCardArtwork(slug: string) {
  return Object.prototype.hasOwnProperty.call(cardArtwork, slug);
}
