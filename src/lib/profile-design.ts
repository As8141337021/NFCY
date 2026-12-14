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
/** Curated luxury palettes. Existing theme IDs remain valid for saved profiles. */
export const PROFILE_PALETTES: Record<ProfileTheme, {name:string; description:string; accent:string; ink:string}> = {
  light: {name:'Porcelain',description:'Ivory · brushed brass',accent:'#80633D',ink:'#FFFFFF'},
  dark: {name:'Obsidian',description:'Black · champagne gold',accent:'#D3B782',ink:'#15120D'},
  ocean: {name:'Coastal Linen',description:'Stone blue · muted bronze',accent:'#526B7D',ink:'#FFFFFF'},
  lavender: {name:'Amethyst Silk',description:'Mauve · antique silver',accent:'#775D80',ink:'#FFFFFF'},
  peach: {name:'Rose Champagne',description:'Blush · warm rose gold',accent:'#936555',ink:'#FFFFFF'},
  emerald: {name:'Emerald Reserve',description:'Forest green · soft gold',accent:'#CFB783',ink:'#111C15'},
  royal: {name:'Midnight Sapphire',description:'Deep navy · polished silver',accent:'#B8CEE3',ink:'#101C2B'},
  magenta: {name:'Bordeaux',description:'Wine · rose gold',accent:'#E3B6A6',ink:'#291722'},
  sunshine: {name:'Champagne',description:'Warm cream · antique gold',accent:'#856638',ink:'#FFFFFF'},
  coral: {name:'Terracotta',description:'Clay · copper',accent:'#9C5946',ink:'#FFFFFF'},
  teal: {name:'Imperial Jade',description:'Deep teal · muted brass',accent:'#C4B38B',ink:'#102624'},
  lime: {name:'Olive Atelier',description:'Sage · olive bronze',accent:'#65704A',ink:'#FFFFFF'},
};
export function profileAccent(theme: ProfileTheme, saved?: string | null) {
  return !saved || saved.toLowerCase() === '#34e0f0' ? PROFILE_PALETTES[theme].accent : saved;
}
export const PROFILE_TYPOGRAPHY = {
  geometric: { label: 'Geometric', description: 'Space Grotesk · Manrope' },
  editorial: { label: 'Editorial', description: 'Georgia · Manrope' },
  minimal: { label: 'Minimal', description: 'System Sans' },
  rounded: { label: 'Rounded', description: 'Manrope' },
  expressive: { label: 'Expressive', description: 'Trebuchet · Manrope' },
  mono: { label: 'Monospace', description: 'JetBrains Mono · Manrope' },
  warm: { label: 'Warm Serif', description: 'Palatino · Manrope' },
  refined: { label: 'Refined Serif', description: 'Garamond · Manrope' },
  readable: { label: 'Wide Sans', description: 'Verdana · System Sans' },
  classic: { label: 'Classic Serif', description: 'Times New Roman · Manrope' },
  humanist: { label: 'Professional Sans', description: 'Arial · System Sans' },
} as const;

export type ProfileTypography = keyof typeof PROFILE_TYPOGRAPHY;
export const PROFILE_TYPOGRAPHY_OPTIONS = Object.keys(PROFILE_TYPOGRAPHY) as ProfileTypography[];

const TEMPLATE_TYPOGRAPHY: Record<typeof PROFILE_TEMPLATES[number][0], ProfileTypography> = {
  corporate: 'geometric',
  luxury: 'editorial',
  minimal: 'minimal',
  entrepreneur: 'rounded',
  creative: 'expressive',
  freelancer: 'mono',
  restaurant: 'warm',
  salon: 'refined',
  realestate: 'readable',
  jewellery: 'classic',
  consultant: 'humanist',
  professional: 'humanist',
};

export function profileDesign(value: string | null | undefined) {
  const [base, requestedFont] = (value || 'corporate').split('~', 2);
  const suffix = PROFILE_THEMES.find((theme) => base.endsWith('-' + theme));
  const requestedTemplate = suffix ? base.slice(0, -suffix.length - 1) : base;
  const template = PROFILE_TEMPLATES.find(([id]) => id === requestedTemplate)?.[0] ?? 'corporate';
  const typography = PROFILE_TYPOGRAPHY_OPTIONS.find((font) => font === requestedFont) ?? null;
  return {
    theme: suffix ?? 'dark',
    template,
    typography,
    resolvedTypography: typography ?? TEMPLATE_TYPOGRAPHY[template],
  };
}

/** A suffix is saved only for overrides. Older template strings use their template's default font. */
export function profileTemplate(template: string, theme: ProfileTheme, typography = profileDesign(template).typography) {
  return profileDesign(template).template
    + (theme === 'dark' ? '' : '-' + theme)
    + (typography ? '~' + typography : '');
}
