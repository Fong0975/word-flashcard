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
 * becomes a speaker button, preceded by its label unless the mark hides it,
 * instead of an anchor.
 */
export const MarkdownLink: React.FC<MarkdownLinkProps> = ({
  node,
  href,
  children,
  ...props
}) => {
  const mark = parsePronunciationHref(href);
  if (!mark) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }

  const text = getNodeText(node).trim();
  return (
    <>
      {!mark.hideText && children}
      {text && (
        <InlineSpeechButton
          text={text}
          accent={mark.accent}
          hideAccent={mark.hideAccent}
        />
      )}
    </>
  );
};
