import React from 'react';
import type { ExtraProps } from 'react-markdown';

import {
  getNodeText,
  parsePronunciationHref,
} from '../../features/shared/pronunciationMarkup';

import { InlineSpeechButton } from './InlineSpeechButton';

type MarkdownLinkProps = React.ComponentPropsWithoutRef<'a'> & ExtraProps;

/**
 * Renders a markdown link. Pronunciation markup such as `[word](#say-us)`
 * becomes its label followed by a speaker button instead of an anchor.
 */
export const MarkdownLink: React.FC<MarkdownLinkProps> = ({
  node,
  href,
  children,
  ...props
}) => {
  const accent = parsePronunciationHref(href);
  if (!accent) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }

  const text = getNodeText(node).trim();
  return (
    <>
      {children}
      {text && <InlineSpeechButton text={text} accent={accent} />}
    </>
  );
};
