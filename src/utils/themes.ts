export type ThemeId = 'oranye' | 'hijau' | 'biru' | 'merah' | 'ungu' | 'emas';

export interface ThemePreset {
  id: ThemeId;
  name: string;
  description: string;
  accent: string;
  sidebar: string;
  canvas: string;
  soft: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'oranye',
    name: 'Bara Oranye',
    description: 'Tema klasik hangat Raja Bara',
    accent: '#E6760C',
    sidebar: '#141517',
    canvas: '#F3F4F6',
    soft: '#FFF4E8',
  },
  {
    id: 'hijau',
    name: 'Zamrud Hijau',
    description: 'Segar, bersih, dan bernuansa niaga',
    accent: '#059669',
    sidebar: '#0E241E',
    canvas: '#F0F7F4',
    soft: '#E7F6F0',
  },
  {
    id: 'biru',
    name: 'Samudra Biru',
    description: 'Profesional dan modern',
    accent: '#2563EB',
    sidebar: '#0F1B30',
    canvas: '#F0F4FA',
    soft: '#EBF2FF',
  },
  {
    id: 'merah',
    name: 'Rubi Merah',
    description: 'Tegas dan berenergi tinggi',
    accent: '#DC2626',
    sidebar: '#241316',
    canvas: '#F8F2F2',
    soft: '#FEECEC',
  },
  {
    id: 'ungu',
    name: 'Ungu Royal',
    description: 'Elegan dan kontemporer',
    accent: '#7C3AED',
    sidebar: '#19122B',
    canvas: '#F4F1FA',
    soft: '#F1EBFE',
  },
  {
    id: 'emas',
    name: 'Kuning Emas',
    description: 'Mewah dan berkarakter industrial',
    accent: '#C2820A',
    sidebar: '#1E1A11',
    canvas: '#F7F5EE',
    soft: '#FEF5E0',
  },
];

export const DEFAULT_THEME_ID: ThemeId = 'oranye';

export function getThemePreset(id?: string): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0];
}
