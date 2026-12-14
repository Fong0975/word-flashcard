import { Accent } from './accents';

/**
 * Pronunciation markup is an ordinary markdown link whose target names the
 * accent, e.g. `[schedule](#say-uk)`. Optional `&`-separated flags after a `?`
 * trim what is shown: `#say-uk?hide-text&hide-accent`.
 */
const HREF_PATTERN = /^#say-(us|uk)(?:\?(.*))?$/;
/** A pronunciation target as written in markdown source. */
const TARGET_SOURCE = String.raw`\]\(#say-(?:us|uk)(?:\?[^\s()]*)?\)`;
const MARKUP_PATTERN = new RegExp(TARGET_SOURCE);
/** The rest of a label, up to and including the pronunciation target. */
const LABEL_TAIL_PATTERN = new RegExp(String.raw`^[^[\]\n]*${TARGET_SOURCE}`);

export interface PronunciationMark {
  accent: Accent;
  hideText: boolean;
  hideAccent: boolean;
}

interface TextTreeNode {
  type: string;
  value?: string;
  children?: TextTreeNode[];
}

export const buildPronunciationHref = (accent: Accent): string =>
  `#say-${accent}`;

/**
 * Returns what `href` asks to pronounce and show, or null if it is an ordinary
 * link. Unknown flags are ignored.
 */
export const parsePronunciationHref = (
  href?: string,
): PronunciationMark | null => {
  const match = href?.match(HREF_PATTERN);
  if (!match) {
    return null;
  }

  const flags = match[2]?.split('&') ?? [];
  return {
    accent: match[1] as Accent,
    hideText: flags.includes('hide-text'),
    hideAccent: flags.includes('hide-accent'),
  };
};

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
