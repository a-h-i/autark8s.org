// Columns for the host grid: rows of at most three, as evenly filled as the count allows.
export function hostColumns(count: number): number {
  const rows = Math.ceil(count / 3);
  return Math.ceil(count / Math.max(rows, 1));
}
