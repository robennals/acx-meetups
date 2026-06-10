/**
 * Feature gates based on environment. The browsing experience never depends on
 * these — they only toggle the database-backed features (auth, bookmarks sync,
 * interest pins). When unset, the app still renders the full map.
 */
export const isDbConfigured = Boolean(
  process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN,
);

export const isAuthConfigured =
  isDbConfigured &&
  Boolean(
    process.env.AUTH_SECRET &&
      ((process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) ||
        process.env.POSTMARK_API_TOKEN),
  );
