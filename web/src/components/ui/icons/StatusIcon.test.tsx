import { render, screen } from '@testing-library/react';

import { ICON_PATHS, IconName } from './iconPaths';
import { StatusIcon, StatusIconTone } from './StatusIcon';

interface StatusIconCase {
  name: string;
  props: {
    name: IconName;
    tone?: StatusIconTone;
    className?: string;
    plain?: boolean;
  };
  expectedClasses: string[];
  absentClasses?: string[];
  iconSize?: string;
}

describe('StatusIcon', () => {
  const tests: StatusIconCase[] = [
    {
      name: 'defaults to the neutral tone',
      props: { name: 'empty' },
      expectedClasses: ['text-gray-600', 'dark:text-gray-300'],
    },
    {
      name: 'applies the error tone',
      props: { name: 'error', tone: 'error' },
      expectedClasses: ['text-error'],
    },
    {
      name: 'applies the warning tone',
      props: { name: 'warning', tone: 'warning' },
      expectedClasses: ['text-yellow-700', 'dark:text-yellow-400'],
    },
    {
      name: 'applies the success tone',
      props: { name: 'success', tone: 'success' },
      expectedClasses: ['text-green-700', 'dark:text-green-400'],
    },
    {
      name: 'appends extra classes',
      props: { name: 'search', className: 'mb-4' },
      expectedClasses: ['glass-panel-card', 'rounded-full', 'mb-4'],
    },
    {
      name: 'draws a larger icon without the round chip when plain',
      iconSize: 'h-16',
      props: { name: 'add', plain: true },
      expectedClasses: ['text-gray-600'],
      absentClasses: ['glass-panel-card', 'rounded-full'],
    },
  ];

  tests.forEach(testCase => {
    const { name, props, expectedClasses } = testCase;
    const { absentClasses = [], iconSize = 'h-8' } = testCase;

    it(name, () => {
      render(<StatusIcon {...props} />);

      const chip = screen.getByTestId('status-icon');
      expect(chip).toHaveAttribute('aria-hidden', 'true');
      expectedClasses.forEach(cls => expect(chip).toHaveClass(cls));
      absentClasses.forEach(cls => expect(chip).not.toHaveClass(cls));
      const path = screen.getByTestId(`status-icon-${props.name}`);
      expect(path).toHaveAttribute('d', ICON_PATHS[props.name]);
      expect(path.parentElement).toHaveClass(iconSize);
    });
  });
});
