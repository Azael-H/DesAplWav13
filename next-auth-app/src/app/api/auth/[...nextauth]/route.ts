import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { findUserByEmail } from "@/lib/users";
import { isBlocked, recordFailedAttempt, clearAttempts } from "@/lib/rateLimiter";

export const authOptions = {
  providers: [
    // ── Google OAuth ──────────────────────────────────────────────────
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    }),

    // ── GitHub OAuth ──────────────────────────────────────────────────
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    }),

    // ── Credenciales (email + contraseña) ─────────────────────────────
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Correo y contraseña son obligatorios.");
        }

        const email = credentials.email.toLowerCase();

        // 1. Verificar bloqueo por intentos fallidos
        const { blocked, minutesLeft } = isBlocked(email);
        if (blocked) {
          throw new Error(
            `Demasiados intentos fallidos. Intenta de nuevo en ${minutesLeft} minuto(s).`
          );
        }

        // 2. Buscar usuario
        const user = findUserByEmail(email);
        if (!user) {
          recordFailedAttempt(email);
          throw new Error("Correo o contraseña incorrectos.");
        }

        // 3. Verificar contraseña con bcrypt
        const passwordMatch = await bcrypt.compare(
          credentials.password,
          user.password
        );
        if (!passwordMatch) {
          recordFailedAttempt(email);
          throw new Error("Correo o contraseña incorrectos.");
        }

        // 4. Login exitoso — limpiar intentos fallidos
        clearAttempts(email);

        return {
          id: user.id,
          name: user.name,
          email: user.email,
        };
      },
    }),
  ],

  pages: {
    signIn: "/signIn",
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
