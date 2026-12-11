import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  getTestRouter,
  TestMemoryRouter,
} from '../../../test-utils/TestMemoryRouter';
import {
  NAVIGATED_AWAY_PATH,
  navigateAway,
} from '../../../test-utils/unsavedChanges';
import { QuestionQuizResult } from '../../../types/api';

import { QuestionQuizPage } from './QuestionQuizPage';

const mockNavigate = vi.fn();
const mockActionClick = vi.fn();

vi.mock('react-router-dom', async () => ({
  ...(await vi.importActual('react-router-dom')),
  useNavigate: () => mockNavigate,
}));

// QuestionQuiz and QuestionQuizResults each get their own dedicated test
// file; here they're stubbed so these tests stay focused on
// QuestionQuizPage's own responsibility: URL config validation, the
// quiz/results state machine, the dynamically-reported footer action, and
// the exit guard.
vi.mock('./QuestionQuiz', () => ({
  QuestionQuiz: (props: {
    onQuizComplete: (results: QuestionQuizResult[]) => void;
    onNextAction?: (
      action: {
        onClick: () => void;
        label: string;
        disabled?: boolean;
        loading?: boolean;
      } | null,
    ) => void;
    onAnswerGlowChange?: (isCorrect: boolean | undefined) => void;
  }) => (
    <div>
      <button onClick={() => props.onAnswerGlowChange?.(true)}>
        Glow correct
      </button>
      <button onClick={() => props.onAnswerGlowChange?.(false)}>
        Glow incorrect
      </button>
      <button onClick={() => props.onAnswerGlowChange?.(undefined)}>
        Glow none
      </button>
      <button
        onClick={() =>
          props.onNextAction?.({
            onClick: mockActionClick,
            label: 'Submit Answer',
          })
        }
      >
        Report Submit Action
      </button>
      <button
        onClick={() =>
          props.onNextAction?.({
            onClick: mockActionClick,
            label: 'Submit Answer',
            loading: true,
          })
        }
      >
        Report Loading Submit Action
      </button>
      <button onClick={() => props.onNextAction?.(null)}>
        Clear Next Action
      </button>
      <button onClick={() => props.onQuizComplete(mockResults)}>
        Complete Quiz
      </button>
    </div>
  ),
}));

vi.mock('./QuestionQuizResults', () => ({
  QuestionQuizResults: (props: { results: QuestionQuizResult[] }) => (
    <div>Results: {props.results.length}</div>
  ),
}));

const mockResults: QuestionQuizResult[] = [
  {
    question: {
      id: 1,
      question: 'Q?',
      answer: 'A',
      option_a: 'A',
      count_failure_practise: 0,
      count_practise: 1,
      notes: '',
      reference: '',
      reminder: null,
    },
    userAnswer: 'A',
    isCorrect: true,
    updatedStats: { countPractise: 1, countFailurePractise: 0 },
  },
];

const renderPage = (path: string) =>
  render(
    <TestMemoryRouter initialEntries={[path]}>
      <QuestionQuizPage />
    </TestMemoryRouter>,
  );

const queryExitDialog = () =>
  screen.queryByRole('heading', { name: 'Exit Quiz' });

describe('QuestionQuizPage', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockActionClick.mockClear();
    // DetailPageLayout renders the real Header, whose useDarkMode hook reads
    // window.matchMedia; jsdom doesn't implement it, so stub it out.
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it.each([
    ['an invalid config', '/question/quiz'],
    ['a valid config', '/question/quiz?count=5'],
  ])('sets the document title with %s', (_, path) => {
    renderPage(path);

    expect(document.title).toBe('Question Quiz | Flashcard');
  });

  describe('config validation', () => {
    it('shows the invalid config screen when count is missing, and navigates home from it', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz');

      expect(
        screen.getByText('Invalid quiz configuration'),
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Back to Home' }));

      expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
    });

    it('shows the invalid config screen when count is not positive', () => {
      renderPage('/question/quiz?count=0');

      expect(
        screen.getByText('Invalid quiz configuration'),
      ).toBeInTheDocument();
    });

    it('renders the quiz when count is valid', () => {
      renderPage('/question/quiz?count=5');

      expect(
        screen.getByRole('button', { name: 'Report Submit Action' }),
      ).toBeInTheDocument();
    });
  });

  describe('answer glow on the content card', () => {
    it.each([
      { button: 'Glow correct', expected: 'glass-glow-green' },
      { button: 'Glow incorrect', expected: 'glass-glow-red' },
    ])(
      'applies $expected when the quiz reports it',
      async ({ button, expected }) => {
        const user = userEvent.setup();
        renderPage('/question/quiz?count=5');

        const card = screen.getByTestId('detail-page-card');
        expect(card).not.toHaveClass('glass-glow');

        await user.click(screen.getByRole('button', { name: button }));

        expect(card).toHaveClass('glass-glow', expected);
      },
    );

    it('removes the glow when the quiz reports no outcome, and on the results view', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');
      const card = screen.getByTestId('detail-page-card');

      await user.click(screen.getByRole('button', { name: 'Glow incorrect' }));
      await user.click(screen.getByRole('button', { name: 'Glow none' }));
      expect(card).not.toHaveClass('glass-glow');

      await user.click(screen.getByRole('button', { name: 'Glow incorrect' }));
      await user.click(screen.getByRole('button', { name: 'Complete Quiz' }));
      expect(screen.getByTestId('detail-page-card')).not.toHaveClass(
        'glass-glow',
      );
    });
  });

  describe('dynamically reported footer action', () => {
    it('renders the reported action as an enabled, spinner-free footer button', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');

      await user.click(
        screen.getByRole('button', { name: 'Report Submit Action' }),
      );

      const footerButton = screen.getByRole('button', {
        name: 'Submit Answer',
      });
      expect(footerButton).not.toBeDisabled();
      expect(
        within(footerButton).queryByTestId('footer-action-spinner'),
      ).not.toBeInTheDocument();

      await user.click(footerButton);

      expect(mockActionClick).toHaveBeenCalled();
    });

    it('removes the footer button once the action is cleared', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');

      await user.click(
        screen.getByRole('button', { name: 'Report Submit Action' }),
      );
      expect(
        screen.getByRole('button', { name: 'Submit Answer' }),
      ).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', { name: 'Clear Next Action' }),
      );
      expect(
        screen.queryByRole('button', { name: 'Submit Answer' }),
      ).not.toBeInTheDocument();
    });

    it('disables the footer button and shows a spinner when the action is loading', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');

      await user.click(
        screen.getByRole('button', { name: 'Report Loading Submit Action' }),
      );

      const footerButton = screen.getByRole('button', {
        name: 'Submit Answer',
      });
      expect(footerButton).toBeDisabled();
      expect(
        within(footerButton).getByTestId('footer-action-spinner'),
      ).toBeInTheDocument();
    });
  });

  describe('state transitions', () => {
    it('switches to results with the retake footer, and back to the quiz when retaking', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');

      await user.click(screen.getByRole('button', { name: 'Complete Quiz' }));

      expect(screen.getByText('Results: 1')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Again' }));

      expect(
        screen.getByRole('button', { name: 'Report Submit Action' }),
      ).toBeInTheDocument();
    });

    it('navigates home when "Home" is pressed', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');

      await user.click(screen.getByRole('button', { name: 'Complete Quiz' }));
      await user.click(screen.getByRole('button', { name: 'Home' }));

      expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
    });
  });

  describe('exit guard while a quiz is in progress', () => {
    it('shows a confirmation dialog instead of navigating, and stays on the quiz when the exit is cancelled', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');

      await user.click(screen.getByRole('button', { name: 'Go back' }));

      expect(queryExitDialog()).toBeInTheDocument();
      expect(mockNavigate).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Continue Quiz' }));

      expect(queryExitDialog()).not.toBeInTheDocument();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('navigates home after confirming the exit', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');

      await user.click(screen.getByRole('button', { name: 'Go back' }));
      await user.click(screen.getByRole('button', { name: 'Exit Quiz' }));

      expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
    });

    it('navigates home directly, without a dialog, from results', async () => {
      const user = userEvent.setup();
      renderPage('/question/quiz?count=5');

      await user.click(screen.getByRole('button', { name: 'Complete Quiz' }));
      await user.click(screen.getByRole('button', { name: 'Go back' }));

      expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
    });

    it.each([
      {
        outcome: 'carries on to the blocked destination when confirmed',
        button: 'Exit Quiz',
        expectedPath: NAVIGATED_AWAY_PATH,
      },
      {
        outcome: 'stays on the quiz when cancelled',
        button: 'Continue Quiz',
        expectedPath: '/question/quiz',
      },
    ])(
      'intercepts a mid-quiz navigation and $outcome, without the home navigation',
      async ({ button, expectedPath }) => {
        const user = userEvent.setup();
        renderPage('/question/quiz?count=5');

        navigateAway();
        expect(queryExitDialog()).toBeInTheDocument();
        expect(getTestRouter().state.location.pathname).toBe('/question/quiz');

        await user.click(screen.getByRole('button', { name: button }));

        expect(queryExitDialog()).not.toBeInTheDocument();
        expect(getTestRouter().state.location.pathname).toBe(expectedPath);
        expect(mockNavigate).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['the results view', '/question/quiz?count=5', true],
      ['an invalid config', '/question/quiz', false],
    ])('does not block navigation on %s', async (_, path, complete) => {
      const user = userEvent.setup();
      renderPage(path);
      if (complete) {
        await user.click(screen.getByRole('button', { name: 'Complete Quiz' }));
      }

      navigateAway();

      expect(queryExitDialog()).not.toBeInTheDocument();
      expect(getTestRouter().state.location.pathname).toBe(NAVIGATED_AWAY_PATH);
    });
  });
});
