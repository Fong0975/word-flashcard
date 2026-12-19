import { Question } from '../../types/api';

import {
  QUESTION_MATCH_GROUP_LABELS,
  getHiddenMatchSnippet,
  getQuestionMatchGroup,
  getQuestionMatchKind,
} from './questionSearchMatch';

const buildQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: 1,
  question: 'Pick one',
  answer: 'A',
  option_a: 'alpha',
  option_b: 'beta',
  count_failure_practise: 0,
  count_practise: 0,
  notes: '',
  reference: '',
  reminder: null,
  ...overrides,
});

describe('getQuestionMatchKind', () => {
  it.each([
    [
      'question text ignoring case',
      buildQuestion({ question: 'Either A OR B' }),
      'or',
      'question',
    ],
    [
      'an option',
      buildQuestion({ question: 'Pick', option_c: 'nor' }),
      'or',
      'option',
    ],
    ['notes only', buildQuestion({ notes: '- either A or B' }), 'or', 'notes'],
    [
      'reference only',
      buildQuestion({ reference: 'YBM TEST4 Q.102' }),
      'test4',
      'reference',
    ],
    ['no match', buildQuestion(), 'zzz', 'none'],
    ['empty keyword', buildQuestion(), '  ', 'none'],
    [
      'the question text wins over an option',
      buildQuestion({ question: 'a or b', option_a: 'nor' }),
      'or',
      'question',
    ],
    [
      'an option wins over the notes',
      buildQuestion({ option_a: 'nor', notes: 'or' }),
      'or',
      'option',
    ],
    [
      'the notes win over the reference',
      buildQuestion({ notes: 'or', reference: 'or' }),
      'or',
      'notes',
    ],
    [
      'missing options are skipped',
      buildQuestion({ option_b: undefined, option_c: undefined }),
      'beta',
      'none',
    ],
  ])('%s', (_name, question, term, expected) => {
    expect(getQuestionMatchKind(question, term)).toBe(expected);
  });
});

describe('getQuestionMatchGroup', () => {
  it.each([
    ['question text', buildQuestion({ question: 'a or b' }), 'question'],
    ['an option', buildQuestion({ option_a: 'nor' }), 'options'],
    ['notes', buildQuestion({ notes: 'or' }), 'other'],
    ['reference', buildQuestion({ reference: 'or' }), 'other'],
    ['nothing visible', buildQuestion(), 'other'],
  ])('puts %s in the right group', (_name, question, expected) => {
    expect(getQuestionMatchGroup(question, 'or')).toBe(expected);
  });

  it('has a label for every group', () => {
    expect(Object.keys(QUESTION_MATCH_GROUP_LABELS).sort()).toEqual([
      'options',
      'other',
      'question',
    ]);
  });
});

describe('getHiddenMatchSnippet', () => {
  it.each([
    ['the question text matched', buildQuestion({ question: 'a or b' }), null],
    ['an option matched', buildQuestion({ option_a: 'nor' }), null],
    ['nothing matched', buildQuestion(), null],
    [
      'the notes matched',
      buildQuestion({ notes: '## Tip\n- either A **or** B' }),
      { kind: 'notes', text: 'Tip - either A or B' },
    ],
    [
      'the reference matched',
      buildQuestion({ reference: 'Google Gemini Sample Q01' }),
      { kind: 'reference', text: 'Google Gemini Sample Q01' },
    ],
  ])('%s', (_name, question, expected) => {
    const term = expected?.kind === 'reference' ? 'gemini' : 'or';
    expect(getHiddenMatchSnippet(question, term)).toEqual(expected);
  });
});
