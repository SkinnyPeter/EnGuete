const testDatabaseUrl = process.env.DATABASE_URL_TEST;

if (!testDatabaseUrl) {
  throw new Error("DATABASE_URL_TEST is required for integration tests.");
}

assertSafeTestDatabaseUrl(testDatabaseUrl);

process.env.DATABASE_URL = testDatabaseUrl;
process.env.NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET ?? "integration-test-secret";
process.env.NEXTAUTH_URL = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

function assertSafeTestDatabaseUrl(databaseUrl: string) {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL_TEST must be a valid PostgreSQL URL.");
  }

  const databaseName = parsedUrl.pathname.replace(/^\//, "");

  if (!["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname)) {
    throw new Error("DATABASE_URL_TEST must point at a local database host.");
  }

  if (!databaseName.endsWith("_test")) {
    throw new Error("DATABASE_URL_TEST database name must end with _test.");
  }
}
