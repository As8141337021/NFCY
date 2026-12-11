/** Keep appearance in the existing template string, so legacy profiles and their
 * permanent NFC links require no migration. An unsuffixed template stays dark. */
export const PROFILE_TEMPLATES = [
  ['corporate', 'Corporate'], ['luxury', 'Luxury'], ['minimal', 'Minimal'],
  ['entrepreneur', 'Entrepreneur'], ['creative', 'Creative'], ['freelancer', 'Freelancer'],
  ['restaurant', 'Restaurant'], ['salon', 'Salon'], ['realestate', 'Real estate'],
  ['jewellery', 'Jewellery'], ['consultant', 'Consultant'], ['professional', 'Professional'],
] as const;
export const PROFILE_THEMES = ['light', 'dark', 'ocean', 'lavender', 'peach', 'emerald', 'royal', 'magenta', 'sunshine', 'coral', 'teal', 'lime'] as const;
export type ProfileTheme = typeof PROFILE_THEMES[number];
export function profileDesign(value: string | null | undefined) {
  const raw = value || 'corporate';
  const theme: ProfileTheme = PROFILE_THEMES.find(t => raw.endsWith('-' + t)) ?? 'dark';
  const requested = raw.replace(/-(light|dark|ocean|lavender|peach|emerald|royal|magenta|sunshine|coral|teal|lime)$/, '');
  const template = PROFILE_TEMPLATES.find(([id]) => id === requested)?.[0] ?? 'corporate';
  return { theme, template };
}
export function profileTemplate(template: string, theme: ProfileTheme) {
  return profileDesign(template).template + (theme === 'dark' ? '' : '-' + theme);
}
