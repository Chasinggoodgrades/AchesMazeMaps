import type { ReactNode } from "react";

interface Props<T> {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: (option: T) => ReactNode;
}

/** Buttons of which one is on. */
export function Choice<T extends string | null>({ options, value, onChange, label }: Props<T>) {
  return options.map((option) => (
    <button key={option ?? ""} type="button" className={option === value ? "on" : undefined} aria-pressed={option === value} onClick={() => onChange(option)}>
      {label(option)}
    </button>
  ));
}
