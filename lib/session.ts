import { auth } from "./auth";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
};

export async function requireUser(request: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({
    headers: request.headers,
  });
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
  };
}
