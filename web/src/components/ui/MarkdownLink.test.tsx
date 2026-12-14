import { render, screen } from '@testing-library/react';

import { MarkdownLink } from './MarkdownLink';

const textNode = (value: string) => ({
  type: 'element' as const,
  tagName: 'a',
  properties: {},
  children: [{ type: 'text' as const, value }],
});

describe('MarkdownLink', () => {
  it.each([
    {
      name: 'renders an ordinary link as an anchor',
      href: '/word/apple',
      text: 'apple',
      links: 1,
      buttons: 0,
    },
    {
      name: 'renders pronunciation markup as a speaker button',
      href: '#say-us',
      text: 'apple',
      links: 0,
      buttons: 1,
    },
    {
      name: 'renders no button when there is nothing to read',
      href: '#say-uk',
      text: ' ',
      links: 0,
      buttons: 0,
    },
  ])('$name', ({ href, text, links, buttons }) => {
    render(
      <MarkdownLink href={href} node={textNode(text)}>
        {text}
      </MarkdownLink>,
    );

    expect(screen.queryAllByRole('link')).toHaveLength(links);
    expect(screen.queryAllByRole('button')).toHaveLength(buttons);
  });
});
