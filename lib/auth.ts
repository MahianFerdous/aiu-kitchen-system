import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      id: "student-login",
      name: "Student Login",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            throw new Error("Missing email or password");
          }

          const student = await prisma.student.findUnique({
            where: { student_email: credentials.email as string },
          });

          if (!student) {
            throw new Error("Student not found");
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password as string,
            student.password_hash
          );

          if (!isPasswordValid) {
            throw new Error("Invalid password");
          }

          return {
            id: student.student_id,
            email: student.student_email,
            name: student.student_name,
            role: "student",
            gender: student.gender,
          };
        } catch (error) {
          console.error("[AUTH ERROR]", error);
          return null;
        }
      },
    }),
    Credentials({
      id: "admin-login",
      name: "Admin Login",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const admin = await prisma.admin.findUnique({
          where: { admin_email: credentials.email as string },
        });

        if (!admin) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password as string,
          admin.password_hash
        );

        if (!isPasswordValid) {
          return null;
        }

        return {
          id: admin.admin_id,
          email: admin.admin_email,
          name: admin.admin_name,
          role: "admin",
          adminRole: admin.admin_role,
        };
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.gender = (user as { gender?: string }).gender;
        token.adminRole = (user as { adminRole?: string }).adminRole;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.gender = token.gender as string;
        session.user.adminRole = token.adminRole as string;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET,
});
