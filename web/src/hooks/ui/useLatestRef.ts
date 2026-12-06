import { useLayoutEffect, useRef, type MutableRefObject } from 'react';

/**
 * Keeps a ref pointing at the latest value so callbacks and effects can read
 * it without listing it as a dependency.
 *
 * The ref is updated in a layout effect rather than during render, so it never
 * changes as a side effect of a render that React later discards. It is
 * already up to date by the time any effect of the same commit runs.
 *
 * @param value - The value to track.
 * @returns A stable ref whose `current` holds the value of the last commit.
 */
export const useLatestRef = <T>(value: T): MutableRefObject<T> => {
  const ref = useRef(value);

  useLayoutEffect(() => {
    ref.current = value;
  });

  return ref;
};
