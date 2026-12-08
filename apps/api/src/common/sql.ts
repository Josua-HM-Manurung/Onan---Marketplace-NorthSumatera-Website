/** Anything with TypeORM's DataSource.query signature (the real DataSource, an EntityManager, or a test stub). */
export type Queryable = { query(sql: string, params?: unknown[]): Promise<any> };

/**
 * TypeORM's postgres driver returns plain rows for SELECT but `[rows, affectedCount]`
 * for INSERT/UPDATE/DELETE ... RETURNING. This normalises both to rows.
 */
export function rowsOf<T>(result: unknown): T[] {
  if (Array.isArray(result) && result.length === 2 && Array.isArray(result[0]) && typeof result[1] === "number") {
    return result[0] as T[];
  }
  return (Array.isArray(result) ? result : []) as T[];
}

export async function many<T>(db: Queryable, sql: string, params: unknown[] = []): Promise<T[]> {
  return rowsOf<T>(await db.query(sql, params));
}

export async function one<T>(db: Queryable, sql: string, params: unknown[] = []): Promise<T | null> {
  return (await many<T>(db, sql, params))[0] ?? null;
}

/** Postgres literal for a real[] parameter. */
export function realArray(values: number[]): string {
  return `{${values.map((v) => (Number.isFinite(v) ? v.toFixed(6) : "0")).join(",")}}`;
}

/** pgvector text literal, e.g. "[0.1,0.2]". */
export function vectorLiteral(values: number[]): string {
  return `[${values.map((v) => (Number.isFinite(v) ? v.toFixed(6) : "0")).join(",")}]`;
}
