import { Word } from '../../types/api';
import { FamiliarityLevel } from '../../types/base';

import {
  WORD_MATCH_GROUP_LABELS,
  getWordMatchGroup,
  getWordMatchKind,
  getWordMatchSnippet,
} from './wordSearchMatch';

const buildWord = (word: string, definition = '', notes = ''): Word => ({
  id: 1,
  word,
  familiarity: FamiliarityLevel.RED,
  reminder: null,
  count_practise: 0,
  definitions: [
    {
      id: 1,
      definition,
      examples: [],
      notes,
      part_of_speech: 'adj',
      phonetics: {},
    },
  ],
});

describe('getWordMatchKind', () => {
  it.each([
    ['exact word ignoring case', buildWord('Pleasant'), ' pleasant ', 'exact'],
    ['partial word', buildWord('unpleasant'), 'pleasant', 'word'],
    [
      'definition only',
      buildWord('abide', 'a pleasant stay'),
      'pleasant',
      'definition',
    ],
    [
      'notes only',
      buildWord('abide', 'to stay', 'very pleasant'),
      'pleasant',
      'notes',
    ],
    ['no match', buildWord('abide', 'to stay'), 'pleasant', 'none'],
    ['empty keyword', buildWord('pleasant'), '  ', 'none'],
    [
      'the word wins over the definition',
      buildWord('unpleasant', 'pleasant'),
      'pleasant',
      'word',
    ],
    [
      'the definition wins over the notes',
      buildWord('abide', 'pleasant', 'pleasant'),
      'pleasant',
      'definition',
    ],
  ])('%s', (_name, word, term, expected) => {
    expect(getWordMatchKind(word, term)).toBe(expected);
  });
});

describe('getWordMatchGroup', () => {
  it.each([
    ['exact', buildWord('pleasant'), 'exact'],
    ['partial word', buildWord('unpleasant'), 'word'],
    ['definition', buildWord('abide', 'pleasant'), 'other'],
    ['notes', buildWord('abide', '', 'pleasant'), 'other'],
    ['a word that matches nowhere visible', buildWord('abide'), 'other'],
  ])('puts %s in the right group', (_name, word, expected) => {
    expect(getWordMatchGroup(word, 'pleasant')).toBe(expected);
  });

  it('has a label for every group', () => {
    expect(Object.keys(WORD_MATCH_GROUP_LABELS).sort()).toEqual([
      'exact',
      'other',
      'word',
    ]);
  });
});

describe('getWordMatchSnippet', () => {
  it.each([
    ['the word itself matched', buildWord('pleasant'), null],
    ['nothing matched', buildWord('abide', 'to stay'), null],
    [
      'a definition matched',
      buildWord('abide', 'a pleasant stay'),
      { kind: 'definition', text: 'a pleasant stay' },
    ],
    [
      'only the notes matched',
      buildWord('abide', 'to stay', '## Tip\n- **pleasant** word'),
      { kind: 'notes', text: 'Tip - pleasant word' },
    ],
  ])('%s', (_name, word, expected) => {
    expect(getWordMatchSnippet(word, 'pleasant')).toEqual(expected);
  });
});
