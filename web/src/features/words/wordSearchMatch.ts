import { Word } from '../../types/api';
import { buildSnippet, containsTerm } from '../../utils/textMatch';

/** Where a keyword was found in a word, best match first. */
export type WordMatchKind = 'exact' | 'word' | 'definition' | 'notes' | 'none';

/** Result groups shown under a search, in the order the API ranks them. */
export type WordMatchGroup = 'exact' | 'word' | 'other';

export const WORD_MATCH_GROUP_LABELS: Record<WordMatchGroup, string> = {
  exact: 'Exact match',
  word: 'Word matches',
  other: 'Found in definitions and notes',
};

/**
 * Classifies how `word` matches a search keyword, mirroring the tiers the
 * words API ranks by (exact word, partial word, then definition or notes).
 *
 * @param word - Word returned by the search.
 * @param term - Committed keyword; an empty keyword yields `none`.
 */
export const getWordMatchKind = (word: Word, term: string): WordMatchKind => {
  const keyword = term.trim();
  if (!keyword) {
    return 'none';
  }
  if (word.word.toLowerCase() === keyword.toLowerCase()) {
    return 'exact';
  }
  if (containsTerm(word.word, keyword)) {
    return 'word';
  }
  if (word.definitions.some(def => containsTerm(def.definition, keyword))) {
    return 'definition';
  }
  if (word.definitions.some(def => containsTerm(def.notes, keyword))) {
    return 'notes';
  }
  return 'none';
};

/**
 * Maps a match kind to its result group. A word that matches nowhere (e.g.
 * found through a field the card cannot show) joins the weakest group.
 */
export const getWordMatchGroup = (word: Word, term: string): WordMatchGroup => {
  const kind = getWordMatchKind(word, term);
  return kind === 'exact' || kind === 'word' ? kind : 'other';
};

/**
 * Excerpt of the definition or notes text that contains the keyword, for the
 * words that were found only through those fields.
 *
 * @returns The match kind with its excerpt, or null when the word itself matched.
 */
export const getWordMatchSnippet = (
  word: Word,
  term: string,
): { kind: 'definition' | 'notes'; text: string } | null => {
  const kind = getWordMatchKind(word, term);
  if (kind !== 'definition' && kind !== 'notes') {
    return null;
  }

  for (const def of word.definitions) {
    const snippet = buildSnippet(
      kind === 'definition' ? def.definition : def.notes,
      term,
    );
    if (snippet) {
      return {
        kind,
        text: `${snippet.before}${snippet.match}${snippet.after}`,
      };
    }
  }
  return null;
};
