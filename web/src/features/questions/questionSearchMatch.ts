import { Question } from '../../types/api';
import { buildSnippet, containsTerm } from '../../utils/textMatch';

/** Where a keyword was found in a question, best match first. */
export type QuestionMatchKind =
  'question' | 'option' | 'notes' | 'reference' | 'none';

/** Result groups shown under a search, in the order the API ranks them. */
export type QuestionMatchGroup = 'question' | 'options' | 'other';

export const QUESTION_MATCH_GROUP_LABELS: Record<QuestionMatchGroup, string> = {
  question: 'Question matches',
  options: 'Found in options',
  other: 'Found in notes and reference',
};

/** Source labels for the matches the card does not display itself. */
export const HIDDEN_MATCH_LABELS = {
  notes: 'In notes',
  reference: 'In reference',
} as const;

const getOptions = (question: Question): string[] =>
  [
    question.option_a,
    question.option_b,
    question.option_c,
    question.option_d,
  ].filter((option): option is string => Boolean(option));

/**
 * Classifies how `question` matches a search keyword, mirroring the tiers the
 * questions API ranks by (question text, options, then notes and reference).
 *
 * @param question - Question returned by the search.
 * @param term - Committed keyword; an empty keyword yields `none`.
 */
export const getQuestionMatchKind = (
  question: Question,
  term: string,
): QuestionMatchKind => {
  if (!term.trim()) {
    return 'none';
  }
  if (containsTerm(question.question, term)) {
    return 'question';
  }
  if (getOptions(question).some(option => containsTerm(option, term))) {
    return 'option';
  }
  if (containsTerm(question.notes, term)) {
    return 'notes';
  }
  if (containsTerm(question.reference, term)) {
    return 'reference';
  }
  return 'none';
};

/**
 * Maps a match kind to its result group. A question that matches nowhere
 * visible joins the weakest group.
 */
export const getQuestionMatchGroup = (
  question: Question,
  term: string,
): QuestionMatchGroup => {
  const kind = getQuestionMatchKind(question, term);
  if (kind === 'question') {
    return 'question';
  }
  return kind === 'option' ? 'options' : 'other';
};

/**
 * Excerpt of the notes or reference that contains the keyword, for the
 * questions found only through those fields, which the card does not display.
 *
 * @returns The match kind with its excerpt, or null when the keyword is in the
 *   question text or an option, both of which the card marks directly.
 */
export const getHiddenMatchSnippet = (
  question: Question,
  term: string,
): { kind: 'notes' | 'reference'; text: string } | null => {
  const kind = getQuestionMatchKind(question, term);
  if (kind !== 'notes' && kind !== 'reference') {
    return null;
  }

  const snippet = buildSnippet(question[kind], term);
  return snippet
    ? { kind, text: `${snippet.before}${snippet.match}${snippet.after}` }
    : null;
};
