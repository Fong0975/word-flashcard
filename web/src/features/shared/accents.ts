import { SpeechLocale } from './speech';

export type Accent = 'uk' | 'us';

export const ACCENT_CONFIG: Record<
  Accent,
  { label: string; flag: string; title: string; locale: SpeechLocale }
> = {
  uk: {
    label: 'UK',
    flag: '🇬🇧',
    title: 'British pronunciation',
    locale: 'en-GB',
  },
  us: {
    label: 'US',
    flag: '🇺🇸',
    title: 'American pronunciation',
    locale: 'en-US',
  },
};
