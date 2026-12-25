export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** From 0 to 1. Rises fast and then flattens, so one huge value cannot dominate. */
export const saturate = (value: number, scale: number) => 1 - Math.exp(-value / scale);
