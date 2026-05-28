export function getSafeTestDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL_TEST;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL_TEST is required.");
  }

  const url = new URL(databaseUrl);
  const host = url.hostname.toLowerCase();
  const databaseName = url.pathname.replace(/^\//, "");

  if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
    throw new Error("DATABASE_URL_TEST must point to localhost.");
  }

  if (!databaseName.endsWith("_test")) {
    throw new Error("DATABASE_URL_TEST database name must end with _test.");
  }

  return databaseUrl;
}
