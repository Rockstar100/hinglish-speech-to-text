"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function AccountBar() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  if (isPending || !session?.user) return null;

  return (
    <div className="mt-4 flex items-center justify-center gap-3 text-sm text-gray-700">
      <span>{session.user.name || session.user.email}</span>
      <button
        type="button"
        onClick={async () => {
          await authClient.signOut();
          router.push("/sign-in");
          router.refresh();
        }}
        className="rounded-md border border-gray-300 bg-white px-3 py-1 font-medium hover:bg-gray-50"
      >
        Sign out
      </button>
    </div>
  );
}
