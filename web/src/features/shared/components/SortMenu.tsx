import { ActionButton } from '../../../components/ui/ActionButton';
import { ICON_PATHS } from '../../../components/ui/icons/iconPaths';

interface SortOption<TValue extends string> {
  readonly label: string;
  readonly value: TValue;
}

interface SortMenuProps<TValue extends string> {
  /** The first option is shown when `value` matches none of them. */
  readonly options: readonly SortOption<TValue>[];
  readonly value: string;
  readonly onChange: (value: TValue) => void;
  /** Optional explanation shown as a tooltip when hovering the button. */
  readonly hint?: string;
}

/**
 * Dropdown for picking the sort order of an entity list. It opens to the right
 * of its left edge, so it is meant to sit at the start of a row.
 */
export const SortMenu = <TValue extends string>({
  options,
  value,
  onChange,
  hint,
}: SortMenuProps<TValue>) => {
  const label =
    options.find(option => option.value === value)?.label ?? options[0].label;

  return (
    <ActionButton
      title={hint}
      label={label}
      ariaLabel={`Sort: ${label}`}
      menuAlign='left'
      icon={
        <svg
          className='h-4 w-4'
          fill='none'
          viewBox='0 0 24 24'
          strokeWidth={1.5}
          stroke='currentColor'
          strokeLinecap='round'
          strokeLinejoin='round'
          aria-hidden='true'
        >
          <path d={ICON_PATHS.sort} />
        </svg>
      }
      items={options.map(option => ({
        id: option.value || 'default',
        label: option.label,
        isSelected: option.value === value,
        onClick: () => onChange(option.value),
      }))}
    />
  );
};
