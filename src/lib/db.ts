import { neon } from "@neondatabase/serverless";

/** Resolve the connection string supplied by the Neon Vercel integration. */
export function sqlClient() {
  const connectionString =
    process.env.DATABASE_URL ||
    process.env.MYWOOSH_DATABASE_URL ||
    process.env.MYWOOSH_POSTGRES_URL ||
    process.env.MYWOOSH_POSTGRES_URL_NON_POOLING;

  if (!connectionString) {
    throw new Error("Neon database URL is not configured for this deployment.");
  }
  return neon(connectionString);
}
