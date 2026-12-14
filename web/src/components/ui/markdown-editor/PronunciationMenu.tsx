import React from 'react';

import { ACCENT_CONFIG, Accent } from '../../../features/shared/accents';
import { SymbolButton } from '../../../types/components';
import { SpeakerIcon } from '../icons/SpeakerIcon';

import { SymbolsMenu } from './SymbolsMenu';

const ACCENT_ITEMS: readonly SymbolButton[] = (['us', 'uk'] as const).map(
  accent => ({ label: ACCENT_CONFIG[accent].label, value: accent }),
);

interface PronunciationMenuProps {
  disabled: boolean;
  /** Styles the trigger like its neighbouring toolbar buttons. */
  buttonClassName: string;
  onSelect: (accent: Accent) => void;
}

/** Toolbar dropdown that picks the accent of a new pronunciation mark. */
export const PronunciationMenu: React.FC<PronunciationMenuProps> = ({
  disabled,
  buttonClassName,
  onSelect,
}) => (
  <SymbolsMenu
    disabled={disabled}
    items={ACCENT_ITEMS}
    onInsert={value => onSelect(value as Accent)}
    trigger={
      <button
        type='button'
        disabled={disabled}
        title='Pronunciation'
        aria-label='Pronunciation'
        className={buttonClassName}
      >
        <SpeakerIcon className='h-4 w-4' />
      </button>
    }
  />
);
