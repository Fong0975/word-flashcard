import React from 'react';

import { ACCENT_CONFIG, Accent } from '../../features/shared/accents';
import { warmUpSpeech } from '../../features/shared/speech';
import { useSpeech } from '../../hooks/useSpeech';

import { SpeakerIcon } from './icons/SpeakerIcon';
import { SPEECH_BUTTON_TONES } from './speechButtonStyles';

interface InlineSpeechButtonProps {
  text: string;
  accent: Accent;
  /** Shows only the speaker icon; the accent stays in the tooltip and label. */
  hideAccent?: boolean;
}

/**
 * Compact speaker button that sits inside running text and reads `text` aloud
 * in the given accent.
 */
export const InlineSpeechButton: React.FC<InlineSpeechButtonProps> = ({
  text,
  accent,
  hideAccent = false,
}) => {
  const { isSpeaking, speak } = useSpeech();
  const { label, title, locale } = ACCENT_CONFIG[accent];

  return (
    <button
      // Markdown previews live inside forms, which a submit button would send.
      type='button'
      onPointerDown={warmUpSpeech}
      onClick={() => speak(text, locale)}
      title={title}
      aria-label={`Play ${label} pronunciation of ${text}`}
      aria-busy={isSpeaking}
      className={`focus-ring glass-interactive mx-1 inline-flex items-center gap-0.5 rounded-lg px-1.5 py-0.5 align-middle text-xs font-medium not-italic ${
        SPEECH_BUTTON_TONES[isSpeaking ? 'speaking' : 'idle']
      }`}
    >
      <SpeakerIcon className='h-3.5 w-3.5' />
      {!hideAccent && <span>{label}</span>}
    </button>
  );
};
