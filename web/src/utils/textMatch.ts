/** A piece of text and whether it is an occurrence of the searched term. */
export interface TextSegment {
  readonly text: string;
  readonly isMatch: boolean;
}

/** A short excerpt around the first occurrence of a term. */
export interface MatchSnippet {
  readonly before: string;
  readonly match: string;
  readonly after: string;
}

/**
 * Whether `text` contains `term`, ignoring letter case.
 *
 * @param text - Text to look in.
 * @param term - Searched term; an empty (or whitespace-only) term never matches.
 */
export const containsTerm = (text: string, term: string): boolean => {
  const needle = term.trim().toLowerCase();
  return needle !== '' && text.toLowerCase().includes(needle);
};

/**
 * Splits `text` into alternating plain and matching segments, ignoring letter
 * case. The segments always concatenate back to `text`.
 *
 * @param text - Text to split.
 * @param term - Searched term; an empty term yields a single plain segment.
 */
export const splitByTerm = (text: string, term: string): TextSegment[] => {
  const needle = term.trim().toLowerCase();
  if (!text || !needle) {
    return text ? [{ text, isMatch: false }] : [];
  }

  const lowerText = text.toLowerCase();
  const segments: TextSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const index = lowerText.indexOf(needle, cursor);
    if (index === -1) {
      break;
    }
    if (index > cursor) {
      segments.push({ text: text.slice(cursor, index), isMatch: false });
    }
    segments.push({
      text: text.slice(index, index + needle.length),
      isMatch: true,
    });
    cursor = index + needle.length;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isMatch: false });
  }

  return segments;
};

/**
 * Turns markdown-ish text into one plain line: drops the common markup
 * characters and collapses all whitespace.
 */
export const toPlainLine = (text: string): string =>
  text
    .replace(/[`*#>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Builds an excerpt around the first occurrence of `term`, with up to `radius`
 * characters of context on each side. An ellipsis marks a cut side.
 *
 * @param text - Text to excerpt (flattened with {@link toPlainLine} first).
 * @param term - Searched term.
 * @param radius - Context characters kept on each side.
 * @returns The excerpt, or null when the term does not occur.
 */
export const buildSnippet = (
  text: string,
  term: string,
  radius = 40,
): MatchSnippet | null => {
  const needle = term.trim().toLowerCase();
  const line = toPlainLine(text);
  const index = needle ? line.toLowerCase().indexOf(needle) : -1;
  if (index === -1) {
    return null;
  }

  const start = Math.max(0, index - radius);
  const end = Math.min(line.length, index + needle.length + radius);

  return {
    before: `${start > 0 ? '…' : ''}${line.slice(start, index)}`,
    match: line.slice(index, index + needle.length),
    after: `${line.slice(index + needle.length, end)}${end < line.length ? '…' : ''}`,
  };
};
