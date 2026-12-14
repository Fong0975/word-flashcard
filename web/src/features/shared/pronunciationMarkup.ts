import { Accent } from './accents';

/**
 * Pronunciation markup is an ordinary markdown link whose target names the
 * accent, e.g. `[schedule](#say-uk)`.
 */
const HREF_PATTERN = /^#say-(us|uk)$/;
const MARKUP_PATTERN = /\]\(#say-(?:us|uk)\)/;
/** The rest of a label, up to and including the pronunciation target. */
const LABEL_TAIL_PATTERN = /^[^[\]\n]*\]\(#say-(?:us|uk)\)/;

interface TextTreeNode {
  type: string;
  value?: string;
  children?: TextTreeNode[];
}

export const buildPronunciationHref = (accent: Accent): string =>
  `#say-${accent}`;

/** Returns the accent named by `href`, or null if it is an ordinary link. */
export const parsePronunciationHref = (href?: string): Accent | null =>
  (href?.match(HREF_PATTERN)?.[1] as Accent | undefined) ?? null;

export const hasPronunciationMarkup = (content: string): boolean =>
  MARKUP_PATTERN.test(content);

/**
 * If `position` falls inside the label of a pronunciation link, returns the
 * position right after that link; otherwise returns `position` unchanged.
 */
export const skipPronunciationLabel = (
  value: string,
  position: number,
): number => {
  const tail = value.slice(position).match(LABEL_TAIL_PATTERN);
  return tail ? position + tail[0].length : position;
};

/** Concatenates the text of a rendered markdown (hast) node and its children. */
export const getNodeText = (node?: TextTreeNode): string => {
  if (!node) {
    return '';
  }
  if (node.type === 'text') {
    return node.value ?? '';
  }
  return (node.children ?? []).map(getNodeText).join('');
};
