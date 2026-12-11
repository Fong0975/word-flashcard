import { render, screen } from '@testing-library/react';

import { ICON_PATHS, IconName } from './iconPaths';
import { StatusIcon, StatusIconTone } from './StatusIcon';

interface StatusIconCase {
  name: string;
  props: { name: IconName; tone?: StatusIconTone; className?: string };
  expectedClasses: string[];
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
  ];

  tests.forEach(({ name, props, expectedClasses }) => {
    it(name, () => {
      render(<StatusIcon {...props} />);

      const chip = screen.getByTestId('status-icon');
      expect(chip).toHaveAttribute('aria-hidden', 'true');
      expectedClasses.forEach(cls => expect(chip).toHaveClass(cls));
      expect(screen.getByTestId(`status-icon-${props.name}`)).toHaveAttribute(
        'd',
        ICON_PATHS[props.name],
      );
    });
  });
});
