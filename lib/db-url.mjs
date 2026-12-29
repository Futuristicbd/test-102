// Neon adds channel_binding to its URLs; postgres.js would forward it to the server, which rejects it.
export function databaseUrl() {
  const raw = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!raw) return null;
  const url = new URL(raw);
  url.searchParams.delete("channel_binding");
  return url.toString();
}
