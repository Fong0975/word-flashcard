import type { ReactElement } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MockInstance } from 'vitest';

import { Question } from '../../../types/api';
import { apiService } from '../../../lib/api';
import { TestMemoryRouter } from '../../../test-utils/TestMemoryRouter';
import { modalLeaveMethods } from '../../../test-utils/unsavedChanges';

import { QuestionFormModal } from './QuestionFormModal';

const renderModal = (ui: ReactElement) =>
  render(
    <TestMemoryRouter initialEntries={['/questions']}>{ui}</TestMemoryRouter>,
  );

const buildQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: 1,
  question: 'What is 2 + 2?',
  answer: 'A',
  option_a: '4',
  option_b: '3',
  option_c: '5',
  option_d: '6',
  count_failure_practise: 0,
  count_practise: 0,
  notes: '',
  reference: '',
  reminder: null,
  ...overrides,
});

describe('QuestionFormModal', () => {
  let consoleErrorSpy: MockInstance;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    vi.restoreAllMocks();
  });

  it('renders nothing when closed', () => {
    const { container } = renderModal(
      <QuestionFormModal isOpen={false} onClose={vi.fn()} mode='create' />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the create-mode title and an empty form', () => {
    renderModal(<QuestionFormModal isOpen onClose={vi.fn()} mode='create' />);

    expect(
      screen.getByRole('heading', { name: 'Add New Question' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Question/ })).toHaveValue('');
    expect(
      screen.getByRole('button', { name: 'Add Question' }),
    ).toBeInTheDocument();
  });

  it('shows the edit-mode title with the question pre-filled', () => {
    renderModal(
      <QuestionFormModal
        isOpen
        onClose={vi.fn()}
        mode='edit'
        question={buildQuestion()}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Edit Question' }),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue('What is 2 + 2?')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Update Question' }),
    ).toBeInTheDocument();
  });

  it('closes without confirming when the close button is clicked on an untouched form', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal(
      <QuestionFormModal
        isOpen
        onClose={onClose}
        mode='edit'
        question={buildQuestion()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Close modal' }));

    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close when the backdrop is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal(<QuestionFormModal isOpen onClose={onClose} mode='create' />);

    await user.click(screen.getByTestId('modal-backdrop'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it.each(modalLeaveMethods)(
    'confirms before discarding unsaved changes when leaving via $via',
    async ({ leave }) => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      renderModal(<QuestionFormModal isOpen onClose={onClose} mode='create' />);
      await user.type(
        screen.getByRole('textbox', { name: /Question/ }),
        'New question?',
      );

      await leave(user);
      expect(screen.getByText('Discard changes?')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Keep editing' }));

      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByRole('textbox', { name: /Question/ })).toHaveValue(
        'New question?',
      );

      await leave(user);
      await user.click(screen.getByRole('button', { name: 'Discard changes' }));

      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it('submits a new question and notifies the parent', async () => {
    const user = userEvent.setup();
    const createQuestionSpy = vi
      .spyOn(apiService, 'createQuestion')
      .mockResolvedValue(buildQuestion());
    const onClose = vi.fn();
    const onQuestionSaved = vi.fn();
    renderModal(
      <QuestionFormModal
        isOpen
        onClose={onClose}
        onQuestionSaved={onQuestionSaved}
        mode='create'
      />,
    );

    await user.type(
      screen.getByRole('textbox', { name: /Question/ }),
      'New question?',
    );
    await user.type(screen.getByLabelText(/Option A/), '4');
    await user.click(
      screen.getByRole('radio', {
        name: 'Mark option A as the correct answer',
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Add Question' }));

    await waitFor(() =>
      expect(createQuestionSpy).toHaveBeenCalledWith(
        expect.objectContaining({ answer: 'A', option_a: '4' }),
      ),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onQuestionSaved).toHaveBeenCalled();
  });

  it('shows an error message when submission fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'createQuestion').mockRejectedValue(
      new Error('network down'),
    );
    renderModal(<QuestionFormModal isOpen onClose={vi.fn()} mode='create' />);

    await user.type(
      screen.getByRole('textbox', { name: /Question/ }),
      'New question?',
    );
    await user.type(screen.getByLabelText(/Option A/), '4');
    await user.click(
      screen.getByRole('radio', {
        name: 'Mark option A as the correct answer',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Add Question' }));

    expect(await screen.findByText('network down')).toBeInTheDocument();
  });

  it('keeps submit disabled until an option is marked as the correct answer', async () => {
    const user = userEvent.setup();
    renderModal(<QuestionFormModal isOpen onClose={vi.fn()} mode='create' />);

    await user.type(
      screen.getByRole('textbox', { name: /Question/ }),
      'New question?',
    );
    await user.type(screen.getByLabelText(/Option A/), '4');
    const submitButton = screen.getByRole('button', { name: 'Add Question' });
    expect(submitButton).toBeDisabled();

    await user.click(
      screen.getByRole('radio', {
        name: 'Mark option A as the correct answer',
      }),
    );
    expect(submitButton).toBeEnabled();
  });

  it('pre-selects the saved answer in edit mode and submits a newly chosen one', async () => {
    const user = userEvent.setup();
    const updateQuestionSpy = vi
      .spyOn(apiService, 'updateQuestion')
      .mockResolvedValue(buildQuestion({ answer: 'C' }));
    renderModal(
      <QuestionFormModal
        isOpen
        onClose={vi.fn()}
        mode='edit'
        question={buildQuestion()}
      />,
    );

    expect(
      screen.getByRole('radio', {
        name: 'Mark option A as the correct answer',
      }),
    ).toBeChecked();

    await user.click(
      screen.getByRole('radio', {
        name: 'Mark option C as the correct answer',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Update Question' }));

    await waitFor(() =>
      expect(updateQuestionSpy).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ answer: 'C' }),
      ),
    );
  });

  it.each<{ mode: 'create' | 'edit'; shown: boolean }>([
    { mode: 'create', shown: false },
    { mode: 'edit', shown: true },
  ])('shows the reminder field in $mode mode: $shown', ({ mode, shown }) => {
    renderModal(
      <QuestionFormModal
        isOpen
        onClose={vi.fn()}
        mode={mode}
        question={mode === 'edit' ? buildQuestion() : undefined}
      />,
    );

    expect(screen.queryByText('Reminder') !== null).toBe(shown);
  });

  it.each<{
    name: string;
    act: (user: ReturnType<typeof userEvent.setup>) => Promise<void>;
    expected: string;
  }>([
    {
      name: 'an edited note',
      act: async user => {
        const input = screen.getByPlaceholderText('Enter reminder note...');
        await user.clear(input);
        await user.type(input, '  renewed note  ');
      },
      expected: 'renewed note',
    },
    {
      name: 'an empty string once the note is unticked',
      act: user =>
        user.click(
          screen.getByRole('checkbox', { name: 'Set a reminder note' }),
        ),
      expected: '',
    },
  ])('submits $name in edit mode', async ({ act, expected }) => {
    const user = userEvent.setup();
    const question = buildQuestion({ reminder: 'old note' });
    const updateQuestionSpy = vi
      .spyOn(apiService, 'updateQuestion')
      .mockResolvedValue(question);
    renderModal(
      <QuestionFormModal
        isOpen
        onClose={vi.fn()}
        mode='edit'
        question={question}
      />,
    );
    expect(screen.getByDisplayValue('old note')).toBeInTheDocument();

    await act(user);
    await user.click(screen.getByRole('button', { name: 'Update Question' }));

    await waitFor(() =>
      expect(updateQuestionSpy).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ reminder: expected }),
      ),
    );
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderModal(<QuestionFormModal isOpen onClose={onClose} mode='create' />);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
