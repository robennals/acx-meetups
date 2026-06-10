import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Postmark from "next-auth/providers/postmark";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { getDb, schema } from "./db";
import { isAuthConfigured } from "./env";

const db = getDb();

const providers: NextAuthConfig["providers"] = [];
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(Google);
}
if (db && process.env.POSTMARK_API_TOKEN) {
  providers.push(
    Postmark({
      apiKey: process.env.POSTMARK_API_TOKEN,
      from: process.env.EMAIL_FROM ?? "meetups@example.com",
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: db
    ? DrizzleAdapter(db, {
        usersTable: schema.users,
        accountsTable: schema.accounts,
        sessionsTable: schema.sessions,
        verificationTokensTable: schema.verificationTokens,
      })
    : undefined,
  providers,
  session: { strategy: db ? "database" : "jwt" },
  trustHost: true,
  pages: {},
});

export { isAuthConfigured };
