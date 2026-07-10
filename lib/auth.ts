import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./constants";

const COOKIE_NAME = "evu_session";
const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "evu-demo-dev-secret-change-in-production"
);

export type Session = {
  userId: string;
  name: string;
  role: Role;
  teamId: string | null;
};

export async function createSession(session: Session) {
  const token = await new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return {
      userId: payload.userId as string,
      name: payload.name as string,
      role: payload.role as Role,
      teamId: (payload.teamId as string | null) ?? null,
    };
  } catch {
    return null;
  }
}

/** Redirects to /login when unauthenticated. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Managers can act on their own team; execs on any team. */
export function canManageTeam(session: Session, teamId: string | null): boolean {
  if (session.role === "EXEC") return true;
  if (session.role === "MANAGER") return teamId !== null && teamId === session.teamId;
  return false;
}
