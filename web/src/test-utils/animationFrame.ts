import { vi } from 'vitest';

/**
 * Replaces `requestAnimationFrame` with a microtask so frame callbacks run
 * right after React has committed the current update, without waiting on
 * jsdom's timer-driven frames. Those frames can lag behind `waitFor`'s
 * timeout when the CI runner is under load. Running them synchronously is not
 * an option: the callback would fire before React rewrites the new value.
 *
 * Restore with `vi.restoreAllMocks()`.
 *
 * @returns The spy installed on `requestAnimationFrame`.
 */
export const flushAnimationFramesAsMicrotasks = () =>
  vi
    .spyOn(globalThis, 'requestAnimationFrame')
    .mockImplementation((callback: FrameRequestCallback) => {
      queueMicrotask(() => callback(performance.now()));
      return 0;
    });
