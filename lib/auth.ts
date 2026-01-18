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
        console.log("========================================");
        console.log("[AUTH] Student login attempt");
        console.log("[AUTH] Email:", credentials?.email);

        try {
          if (!credentials?.email || !credentials?.password) {
            console.log("[AUTH] ERROR: Missing email or password");
            throw new Error("Missing email or password");
          }

          console.log("[AUTH] Looking up student in database...");
          const student = await prisma.student.findUnique({
            where: { student_email: credentials.email as string },
          });

          if (!student) {
            console.log("[AUTH] ERROR: Student not found with email:", credentials.email);
            throw new Error("Student not found");
          }
          console.log("[AUTH] Student found:", student.student_id, "-", student.student_name);

          console.log("[AUTH] Verifying password...");
          const isPasswordValid = await bcrypt.compare(
            credentials.password as string,
            student.password_hash
          );

          if (!isPasswordValid) {
            console.log("[AUTH] ERROR: Invalid password for student:", student.student_id);
            throw new Error("Invalid password");
          }

          console.log("[AUTH] SUCCESS: Student login successful");
          console.log("[AUTH] Student ID:", student.student_id);
          console.log("[AUTH] Gender:", student.gender);
          console.log("========================================");

          return {
            id: student.student_id,
            email: student.student_email,
            name: student.student_name,
            role: "student",
            gender: student.gender,
          };
        } catch (error) {
          console.error("[AUTH] LOGIN ERROR:", error);
          console.log("========================================");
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
        console.log("========================================");
        console.log("[AUTH] Admin login attempt");
        console.log("[AUTH] Email:", credentials?.email);

        if (!credentials?.email || !credentials?.password) {
          console.log("[AUTH] ERROR: Missing email or password");
          return null;
        }

        console.log("[AUTH] Looking up admin in database...");
        const admin = await prisma.admin.findUnique({
          where: { admin_email: credentials.email as string },
        });

        if (!admin) {
          console.log("[AUTH] ERROR: Admin not found with email:", credentials.email);
          return null;
        }
        console.log("[AUTH] Admin found:", admin.admin_id, "-", admin.admin_name);

        console.log("[AUTH] Verifying password...");
        const isPasswordValid = await bcrypt.compare(
          credentials.password as string,
          admin.password_hash
        );

        if (!isPasswordValid) {
          console.log("[AUTH] ERROR: Invalid password for admin:", admin.admin_id);
          return null;
        }

        console.log("[AUTH] SUCCESS: Admin login successful");
        console.log("[AUTH] Admin ID:", admin.admin_id);
        console.log("[AUTH] Admin Role:", admin.admin_role);
        console.log("========================================");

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
