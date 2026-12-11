import { render, screen } from '@testing-library/react';

import { TestMemoryRouter } from './test-utils/TestMemoryRouter';
import App from './App';

// HomePage's own composition (Header/TabNavigation/TabContent) and every
// routed page each have their own dedicated tests; here they're stubbed so
// this file stays focused on App's one real responsibility: the routing
// table itself, which isn't protected by TypeScript (a typo'd path or a
// component wired to the wrong route wouldn't be caught at compile time).
vi.mock('./components', () => ({
  Header: () => <div>Header Stub</div>,
  PageBackground: () => <div>PageBackground Stub</div>,
  TabNavigation: () => <div>TabNavigation Stub</div>,
  TabContent: () => <div>TabContent Stub</div>,
}));

vi.mock('./features/words/word-detail/WordDetailPage', () => ({
  WordDetailPage: () => <div>WordDetailPage Stub</div>,
}));

vi.mock('./features/words/quiz/WordQuizPage', () => ({
  WordQuizPage: () => <div>WordQuizPage Stub</div>,
}));

vi.mock('./features/questions/question-detail/QuestionDetailPage', () => ({
  QuestionDetailPage: () => <div>QuestionDetailPage Stub</div>,
}));

vi.mock('./features/questions/quiz/QuestionQuizPage', () => ({
  QuestionQuizPage: () => <div>QuestionQuizPage Stub</div>,
}));

vi.mock('./features/notes/note-detail/NoteDetailPage', () => ({
  NoteDetailPage: () => <div>NoteDetailPage Stub</div>,
}));

vi.mock('./features/notes/note-form/NoteCreatePage', () => ({
  NoteCreatePage: () => <div>NoteCreatePage Stub</div>,
}));

const renderAt = (path: string) =>
  render(
    <TestMemoryRouter initialEntries={[path]}>
      <App />
    </TestMemoryRouter>,
  );

describe('App routing', () => {
  it('renders the home page layout at /', () => {
    renderAt('/');

    expect(screen.getByText('Header Stub')).toBeInTheDocument();
    expect(screen.getByText('TabNavigation Stub')).toBeInTheDocument();
    expect(screen.getByText('TabContent Stub')).toBeInTheDocument();
    expect(
      screen.getByText('Review words, questions and notes'),
    ).toBeInTheDocument();
  });

  it.each([
    ['/', 'Flashcard'],
    ['/?page=1', 'Flashcard'],
    ['/?tab=foo', 'Flashcard'],
    ['/?tab=words', 'Words | Flashcard'],
    ['/?tab=questions', 'Questions | Flashcard'],
    ['/?tab=notes', 'Notes | Flashcard'],
    ['/?tab=questions&page=3', 'Questions (Page 3) | Flashcard'],
    ['/?page=2', 'Words (Page 2) | Flashcard'],
    ['/?tab=foo&page=2', 'Words (Page 2) | Flashcard'],
    ['/?page=abc', 'Flashcard'],
  ])('titles the home page at %s as "%s"', (path, expectedTitle) => {
    renderAt(path);

    expect(document.title).toBe(expectedTitle);
  });

  it.each([
    ['/word/quiz', 'WordQuizPage Stub'],
    ['/word/apple', 'WordDetailPage Stub'],
    ['/question/quiz', 'QuestionQuizPage Stub'],
    ['/question/1', 'QuestionDetailPage Stub'],
    ['/note/new', 'NoteCreatePage Stub'],
    ['/note/1', 'NoteDetailPage Stub'],
  ])('routes %s to the correct page', async (path, expectedText) => {
    renderAt(path);

    // Each routed page is lazy-loaded, so it only appears after the
    // dynamic import (mocked here) resolves.
    expect(await screen.findByText(expectedText)).toBeInTheDocument();
  });
});
