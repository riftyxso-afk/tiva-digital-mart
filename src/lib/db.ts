import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

const globalForPg = globalThis as unknown as {
  __tivaPgPool?: Pool;
};

function normalizeConnectionString(raw: string) {
  if (raw.includes("sslmode=") && !raw.includes("uselibpqcompat=")) {
    const sep = raw.includes("?") ? "&" : "?";
    return `${raw}${sep}uselibpqcompat=true`;
  }
  return raw;
}

export function getPool(): Pool {
  if (globalForPg.__tivaPgPool) {
    return globalForPg.__tivaPgPool;
  }

  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl || rawUrl === "[SENSITIVE]") {
    throw new Error(
      "DATABASE_URL belum dikonfigurasi. Jalankan `neon env pull` atau isi DATABASE_URL di environment.",
    );
  }

  const connectionString = normalizeConnectionString(rawUrl);
  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 10_000,
    ssl: connectionString.includes("localhost") || connectionString.includes("127.0.0.1")
      ? false
      : { rejectUnauthorized: false },
  });

  try {
    attachDatabasePool(pool);
  } catch {
    // Non-Vercel local runtime safely ignores Fluid compute pool attachment.
  }

  globalForPg.__tivaPgPool = pool;
  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<T[]> {
  const pool = getPool();
  const result = await pool.query<T>(text, params);
  return result.rows;
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export function toIsoString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

export function toNullableIsoString(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return null;
}

export function isUuid(value: string | null | undefined): value is string {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value),
  );
}
