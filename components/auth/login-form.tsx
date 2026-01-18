"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { studentLoginSchema, type StudentLoginInput } from "@/lib/validations/student";
import { adminLoginSchema, type AdminLoginInput } from "@/lib/validations/admin";
import { toast } from "sonner";

export function LoginForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginType, setLoginType] = useState<"student" | "admin">("student");

  const studentForm = useForm<StudentLoginInput>({
    resolver: zodResolver(studentLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const adminForm = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleStudentLogin = async (data: StudentLoginInput) => {
    console.log("========================================");
    console.log("[LOGIN FORM] Student login initiated");
    console.log("[LOGIN FORM] Email:", data.email);
    try {
      setIsLoading(true);
      console.log("[LOGIN FORM] Calling signIn API...");
      const result = await signIn("student-login", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      console.log("[LOGIN FORM] SignIn result:", result);

      if (result?.error) {
        console.log("[LOGIN FORM] ERROR:", result.error);
        toast.error("Invalid email or password");
        return;
      }

      console.log("[LOGIN FORM] SUCCESS - Redirecting to dashboard...");
      toast.success("Login successful!");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      console.error("[LOGIN FORM] EXCEPTION:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
      console.log("========================================");
    }
  };

  const handleAdminLogin = async (data: AdminLoginInput) => {
    console.log("========================================");
    console.log("[LOGIN FORM] Admin login initiated");
    console.log("[LOGIN FORM] Email:", data.email);
    try {
      setIsLoading(true);
      console.log("[LOGIN FORM] Calling signIn API...");
      const result = await signIn("admin-login", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      console.log("[LOGIN FORM] SignIn result:", result);

      if (result?.error) {
        console.log("[LOGIN FORM] ERROR:", result.error);
        toast.error("Invalid email or password");
        return;
      }

      console.log("[LOGIN FORM] SUCCESS - Redirecting to admin dashboard...");
      toast.success("Login successful!");
      router.push("/admin/dashboard");
      router.refresh();
    } catch (error) {
      console.error("[LOGIN FORM] EXCEPTION:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
      console.log("========================================");
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-lg bg-blue-900 flex items-center justify-center">
          <span className="text-white font-bold">AIU</span>
        </div>
        <CardTitle className="text-2xl">Welcome Back</CardTitle>
        <CardDescription>
          Sign in to access the Kitchen Renewal System
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={loginType} onValueChange={(v) => setLoginType(v as "student" | "admin")}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="student">Student</TabsTrigger>
            <TabsTrigger value="admin">Admin</TabsTrigger>
          </TabsList>

          <TabsContent value="student">
            <Form {...studentForm}>
              <form onSubmit={studentForm.handleSubmit(handleStudentLogin)} className="space-y-4">
                <FormField
                  control={studentForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="student@student.aiu.edu.my"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={studentForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            {...field}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign In
                </Button>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="admin">
            <Form {...adminForm}>
              <form onSubmit={adminForm.handleSubmit(handleAdminLogin)} className="space-y-4">
                <FormField
                  control={adminForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="admin@aiu.edu.my"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={adminForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            {...field}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign In as Admin
                </Button>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="flex flex-col gap-4">
        <div className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-blue-600 hover:underline">
            Register here
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
