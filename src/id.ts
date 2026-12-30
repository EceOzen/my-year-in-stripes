let count = 0;

/** A fresh id for each form field, so its label can point to it: "field-1", "field-2"… */
export const newId = (): string => `field-${++count}`;
