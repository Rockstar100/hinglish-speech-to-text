import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <Suspense fallback={<p className="text-gray-600">Loading...</p>}>
        <AuthForm mode="sign-in" />
      </Suspense>
    </main>
  );
}
