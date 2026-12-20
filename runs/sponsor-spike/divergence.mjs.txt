export function firstDivergence(rows) {
  for (const row of rows) {
    if (row.original !== row.candidate) {
      return row;
    }
  }
  return null;
}