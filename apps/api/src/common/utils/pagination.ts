export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export function paginate<T>(items: T[], page: number, pageSize: number, totalItems: number): Paginated<T> {
  return { items, page, pageSize, totalItems, totalPages: Math.ceil(totalItems / pageSize) };
}

export function normalizePage(page?: number): number {
  const p = Math.floor(Number(page) || 1);
  return p < 1 ? 1 : p;
}

export function normalizePageSize(pageSize?: number, fallback = 10): number {
  const s = Math.floor(Number(pageSize) || fallback);
  return Math.min(100, Math.max(1, s));
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isDateOnly(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}
