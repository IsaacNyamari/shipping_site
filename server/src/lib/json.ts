import type { Prisma } from '@prisma/client';

/** Reads a list stored in a JSON column. Some databases hand JSON back as text. */
export function list<T>(value: Prisma.JsonValue | undefined): T[] {
  const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
  return Array.isArray(parsed) ? (parsed as T[]) : [];
}
