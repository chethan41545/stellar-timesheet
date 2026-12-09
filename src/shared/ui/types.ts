/** Option shape shared by every selection control in the UI kit. */
export type SelectOption = { label: string; value: string };

/** Per-field validation messages, keyed by the filter shape's own keys. */
export type FieldErrors<T> = Partial<Record<keyof T, string>>;
