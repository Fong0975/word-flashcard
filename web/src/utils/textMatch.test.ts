import {
  buildSnippet,
  containsTerm,
  splitByTerm,
  toPlainLine,
} from './textMatch';

describe('containsTerm', () => {
  it.each([
    ['A pleasant day', 'PLEASANT', true],
    ['A pleasant day', ' day ', true],
    ['A pleasant day', 'night', false],
    ['A pleasant day', '', false],
    ['A pleasant day', '   ', false],
    ['', 'a', false],
  ])('containsTerm(%j, %j) -> %s', (text, term, expected) => {
    expect(containsTerm(text, term)).toBe(expected);
  });
});

describe('splitByTerm', () => {
  it.each([
    ['empty text', '', 'a', []],
    ['empty term', 'abc', '', [{ text: 'abc', isMatch: false }]],
    ['no occurrence', 'abc', 'x', [{ text: 'abc', isMatch: false }]],
    [
      'match in the middle keeps the original case',
      'an Apple pie',
      'apple',
      [
        { text: 'an ', isMatch: false },
        { text: 'Apple', isMatch: true },
        { text: ' pie', isMatch: false },
      ],
    ],
    [
      'repeated and adjacent matches',
      'abab',
      'ab',
      [
        { text: 'ab', isMatch: true },
        { text: 'ab', isMatch: true },
      ],
    ],
    [
      'regex characters are literal',
      'a.b a*b',
      'a.b',
      [
        { text: 'a.b', isMatch: true },
        { text: ' a*b', isMatch: false },
      ],
    ],
  ])('%s', (_name, text, term, expected) => {
    const segments = splitByTerm(text, term);
    expect(segments).toEqual(expected);
    expect(segments.map(s => s.text).join('')).toBe(text);
  });
});

describe('toPlainLine', () => {
  it('drops markdown markers and collapses whitespace', () => {
    expect(toPlainLine('## 同義詞\n- `abide`: **stay**\n  more')).toBe(
      '同義詞 - abide: stay more',
    );
  });
});

describe('buildSnippet', () => {
  it.each([
    ['term missing', 'hello world', 'xyz', 40, null],
    ['empty term', 'hello world', '', 40, null],
    [
      'short text is kept whole',
      'a pleasant day',
      'pleasant',
      40,
      { before: 'a ', match: 'pleasant', after: ' day' },
    ],
    [
      'long text is cut on both sides with ellipses',
      '0123456789 pleasant 0123456789',
      'pleasant',
      3,
      { before: '…89 ', match: 'pleasant', after: ' 01…' },
    ],
    [
      'match keeps the original case',
      'Very PLEASANT',
      'pleasant',
      40,
      { before: 'Very ', match: 'PLEASANT', after: '' },
    ],
  ])('%s', (_name, text, term, radius, expected) => {
    expect(buildSnippet(text, term, radius)).toEqual(expected);
  });
});
