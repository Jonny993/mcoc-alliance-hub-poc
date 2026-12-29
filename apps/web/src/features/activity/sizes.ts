/** How many rows a page of the log can have; 50 when nothing is chosen. */
export const pageSizes = [25, 50, 100] as const;
export const defaultPageSize = 50;

export function parsePageSize(value: string | undefined): number {
  const wanted = Number(value);
  return pageSizes.find((size) => size === wanted) ?? defaultPageSize;
}
