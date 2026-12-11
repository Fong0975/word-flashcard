import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MockInstance } from 'vitest';

import { TestMemoryRouter } from '../../../test-utils/TestMemoryRouter';
import { Question } from '../../../types/api';
import { apiService } from '../../../lib/api';

import { QuestionDetailPage } from './QuestionDetailPage';

const mockNavigate = vi.fn();
const mockUseParams = vi.fn();

vi.mock('react-router-dom', async () => ({
  ...(await vi.importActual('react-router-dom')),
  useNavigate: () => mockNavigate,
  useParams: () => mockUseParams(),
}));

const buildQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: 1,
  question: 'What is 2 + 2?',
  answer: 'A',
  option_a: '4',
  option_b: '5',
  option_c: '3',
  option_d: '6',
  count_failure_practise: 0,
  count_practise: 0,
  notes: '',
  reference: '',
  reminder: null,
  ...overrides,
});

const renderPage = () =>
  render(
    <TestMemoryRouter>
      <QuestionDetailPage />
    </TestMemoryRouter>,
  );

describe('QuestionDetailPage', () => {
  let consoleErrorSpy: MockInstance;

  beforeEach(() => {
    mockNavigate.mockClear();
    mockUseParams.mockReturnValue({ id: '1' });
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    // DetailPageLayout renders the real Header, whose useDarkMode hook reads
    // window.matchMedia; jsdom doesn't implement it, so stub it out.
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('does not fetch a question when the route has no id', () => {
    mockUseParams.mockReturnValue({ id: undefined });
    const getQuestionSpy = vi.spyOn(apiService, 'getQuestion');

    renderPage();

    expect(getQuestionSpy).not.toHaveBeenCalled();
  });

  it.each<[string, () => Promise<Question>, string]>([
    [
      'while loading',
      () => new Promise<Question>(() => {}),
      'Question - #1 | Flashcard',
    ],
    [
      'once the question is loaded',
      () => Promise.resolve(buildQuestion()),
      'Question - #1 What is 2 + 2? | Flashcard',
    ],
    [
      'with question text over the width limit',
      () => Promise.resolve(buildQuestion({ question: 'q'.repeat(26) })),
      `Question - #1 ${'q'.repeat(24)}… | Flashcard`,
    ],
    [
      'when the question fails to load',
      () => Promise.reject(new Error('question gone')),
      'Question - #1 Not found | Flashcard',
    ],
  ])('sets the document title %s', async (_, getQuestion, expectedTitle) => {
    vi.spyOn(apiService, 'getQuestion').mockImplementation(getQuestion);

    renderPage();

    await waitFor(() => expect(document.title).toBe(expectedTitle));
  });

  it('shows a loading spinner while fetching, and navigates to the questions tab when Go back is clicked', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockReturnValue(
      new Promise<Question>(() => {}),
    );

    renderPage();

    expect(screen.getByRole('status')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go back' }));

    expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
  });

  it('shows an error screen and navigates to the questions tab on failure', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockRejectedValue(
      new Error('question gone'),
    );

    renderPage();

    expect(await screen.findByText('question gone')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back to Home' }));

    expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
  });

  it('navigates to the questions tab when Go back is clicked on the error screen', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockRejectedValue(
      new Error('question gone'),
    );

    renderPage();

    expect(await screen.findByText('question gone')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Go back' }));

    expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
  });

  it('renders question details and navigates to the questions tab when Go back is clicked', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockResolvedValue(buildQuestion());

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'What is 2 + 2?' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Question ID: 1')).toBeInTheDocument();
    expect(screen.getByText('Practice Statistics')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Go back' }));

    expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
  });

  it('clears the reminder from the banner without reloading the question', async () => {
    const user = userEvent.setup();
    const getQuestionSpy = vi
      .spyOn(apiService, 'getQuestion')
      .mockResolvedValue(buildQuestion({ reminder: 'Check the tense' }));
    const clearSpy = vi
      .spyOn(apiService, 'updateQuestionReminder')
      .mockResolvedValue(buildQuestion({ reminder: '' }));

    renderPage();
    expect(await screen.findByText('Check the tense')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear reminder' }));
    await user.click(screen.getByRole('button', { name: 'Clear' }));

    await waitFor(() =>
      expect(screen.queryByText('Check the tense')).not.toBeInTheDocument(),
    );
    expect(clearSpy).toHaveBeenCalledWith(1, '');
    expect(getQuestionSpy).toHaveBeenCalledTimes(1);
  });

  it('shows a toast when clearing the reminder fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockResolvedValue(
      buildQuestion({ reminder: 'Check the tense' }),
    );
    vi.spyOn(apiService, 'updateQuestionReminder').mockRejectedValue(
      new Error('clear failed'),
    );

    renderPage();
    await screen.findByText('Check the tense');

    await user.click(screen.getByRole('button', { name: 'Clear reminder' }));
    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(
      await screen.findByText('Failed to clear reminder: clear failed'),
    ).toBeInTheDocument();
  });

  it('toggles the answer and explanation section', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockResolvedValue(
      buildQuestion({ notes: 'Because 2+2=4.' }),
    );

    renderPage();
    await screen.findByRole('heading', { name: 'What is 2 + 2?' });

    expect(screen.queryByText('Correct Answer:')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Answer & Explanation/ }),
    );

    expect(screen.getByText('Correct Answer:')).toBeInTheDocument();
    expect(screen.getByText('Because 2+2=4.')).toBeInTheDocument();
  });

  it('opens the edit modal when Edit is clicked', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockResolvedValue(buildQuestion());

    renderPage();
    await screen.findByRole('heading', { name: 'What is 2 + 2?' });

    expect(
      screen.queryByRole('heading', { name: 'Edit Question' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit question' }));

    expect(
      await screen.findByRole('heading', { name: 'Edit Question' }),
    ).toBeInTheDocument();
  });

  it('refetches and displays the updated question after a successful edit', async () => {
    const user = userEvent.setup();
    const updatedQuestion = buildQuestion({ question: 'What is 3 + 3?' });
    vi.spyOn(apiService, 'getQuestion')
      .mockResolvedValueOnce(buildQuestion())
      .mockResolvedValueOnce(updatedQuestion);
    vi.spyOn(apiService, 'updateQuestion').mockResolvedValue(updatedQuestion);

    renderPage();
    await screen.findByRole('heading', { name: 'What is 2 + 2?' });

    await user.click(screen.getByRole('button', { name: 'Edit question' }));
    await screen.findByRole('heading', { name: 'Edit Question' });

    await user.click(screen.getByRole('button', { name: 'Update Question' }));

    expect(
      await screen.findByRole('heading', { name: 'What is 3 + 3?' }),
    ).toBeInTheDocument();
  });

  it('deletes the question after confirming, closes back to the questions tab', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockResolvedValue(buildQuestion());
    const deleteSpy = vi
      .spyOn(apiService, 'deleteQuestion')
      .mockResolvedValue(undefined);

    renderPage();
    await screen.findByRole('heading', { name: 'What is 2 + 2?' });

    await user.click(screen.getByRole('button', { name: 'Delete question' }));
    expect(
      await screen.findByRole('heading', { name: 'Delete Question' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete Question' }));

    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith(1));
    expect(mockNavigate).toHaveBeenCalledWith('/?tab=questions');
  });

  it('cancels the delete confirmation without deleting', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getQuestion').mockResolvedValue(buildQuestion());
    const deleteSpy = vi.spyOn(apiService, 'deleteQuestion');

    renderPage();
    await screen.findByRole('heading', { name: 'What is 2 + 2?' });

    await user.click(screen.getByRole('button', { name: 'Delete question' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(
      screen.queryByRole('heading', { name: 'Delete Question' }),
    ).not.toBeInTheDocument();
    expect(deleteSpy).not.toHaveBeenCalled();
  });
});
