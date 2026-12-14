// @vitest-environment node

import {
  buildPronunciationHref,
  getNodeText,
  hasPronunciationMarkup,
  parsePronunciationHref,
  skipPronunciationLabel,
} from './pronunciationMarkup';

describe('buildPronunciationHref', () => {
  it.each([
    { accent: 'us', expected: '#say-us' },
    { accent: 'uk', expected: '#say-uk' },
  ] as const)('builds the $accent href', ({ accent, expected }) => {
    expect(buildPronunciationHref(accent)).toBe(expected);
  });
});

describe('parsePronunciationHref', () => {
  it.each([
    { href: '#say-us', expected: 'us' },
    { href: '#say-uk', expected: 'uk' },
    { href: '#say-fr', expected: null },
    { href: '#say-us-more', expected: null },
    { href: '/word/apple', expected: null },
    { href: undefined, expected: null },
  ])('returns $expected for $href', ({ href, expected }) => {
    expect(parsePronunciationHref(href)).toBe(expected);
  });
});

describe('hasPronunciationMarkup', () => {
  it.each([
    { content: 'say [apple](#say-us) now', expected: true },
    { content: '[apple](#say-uk)', expected: true },
    { content: '[apple](/word/apple)', expected: false },
    { content: '#say-us', expected: false },
  ])('returns $expected for "$content"', ({ content, expected }) => {
    expect(hasPronunciationMarkup(content)).toBe(expected);
  });
});

describe('skipPronunciationLabel', () => {
  it.each([
    {
      name: 'moves past the mark when inside its label',
      value: '[apple pie](#say-us) end',
      position: 6,
      expected: 20,
    },
    {
      name: 'stays put outside a label',
      value: 'apple [pie](#say-us)',
      position: 5,
      expected: 5,
    },
    {
      name: 'stays put inside an ordinary link label',
      value: '[apple](url)',
      position: 6,
      expected: 6,
    },
    {
      name: 'ignores a mark on a later line',
      value: 'apple\n](#say-us)',
      position: 5,
      expected: 5,
    },
  ])('$name', ({ value, position, expected }) => {
    expect(skipPronunciationLabel(value, position)).toBe(expected);
  });
});

describe('getNodeText', () => {
  it.each([
    {
      name: 'returns an empty string without a node',
      node: undefined,
      text: '',
    },
    {
      name: 'joins the text of nested nodes',
      node: {
        type: 'element',
        children: [
          { type: 'text', value: 'take ' },
          { type: 'element', children: [{ type: 'text', value: 'off' }] },
        ],
      },
      text: 'take off',
    },
    {
      name: 'ignores comments',
      node: {
        type: 'element',
        children: [{ type: 'comment', value: 'hidden' }],
      },
      text: '',
    },
  ])('$name', ({ node, text }) => {
    expect(getNodeText(node)).toBe(text);
  });
});
