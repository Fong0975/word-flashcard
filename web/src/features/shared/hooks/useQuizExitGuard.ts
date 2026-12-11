import { useUnsavedChangesGuard } from '../../../hooks/ui/useUnsavedChangesGuard';

interface UseQuizExitGuardOptions {
  /** Whether the guard should be armed (e.g. quiz in progress with a valid config) */
  isActive: boolean;
  /** Called to leave the quiz once the user confirms (or when back is pressed while inactive) */
  onExit: () => void;
}

interface UseQuizExitGuardReturn {
  showExitConfirm: boolean;
  handleBackButton: () => void;
  handleExitConfirm: () => void;
  handleExitCancel: () => void;
}

/**
 * Guards against accidentally losing quiz progress through an in-app leave
 * control, any in-app navigation (header logo, browser back) or a tab
 * close/refresh, showing a confirmation dialog instead.
 */
export const useQuizExitGuard = ({
  isActive,
  onExit,
}: UseQuizExitGuardOptions): UseQuizExitGuardReturn => {
  const { showConfirm, requestLeave, confirmLeave, cancelLeave } =
    useUnsavedChangesGuard({ isDirty: isActive, onLeave: onExit });

  return {
    showExitConfirm: showConfirm,
    handleBackButton: requestLeave,
    handleExitConfirm: confirmLeave,
    handleExitCancel: cancelLeave,
  };
};
