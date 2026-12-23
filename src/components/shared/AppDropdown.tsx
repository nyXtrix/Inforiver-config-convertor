import { Dropdown, Option, makeStyles } from '@fluentui/react-components';

const useStyles = makeStyles({
  dropdown: { minWidth: 0 },
  listbox: { maxHeight: '280px', overflowY: 'auto' },
});

interface AppDropdownProps<T extends string> {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function AppDropdown<T extends string>({ value, options, onChange }: AppDropdownProps<T>) {
  const styles = useStyles();

  return (
    <Dropdown
      className={styles.dropdown}
      positioning={{ position: 'below', align: 'start', autoSize: 'height', matchTargetSize: 'width' }}
      listbox={{ className: styles.listbox }}
      value={options.find((option) => option.value === value)?.label}
      selectedOptions={[value]}
      onOptionSelect={(_, { optionValue }) => {
        const option = options.find((item) => item.value === optionValue);
        if (option && option.value !== value) onChange(option.value);
      }}
    >
      {options.map((option) => <Option key={option.value} value={option.value}>{option.label}</Option>)}
    </Dropdown>
  );
}
