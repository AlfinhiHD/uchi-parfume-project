import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./prisma";
import type { UserRole } from "@prisma/client";

const SESSION_COOKIE_NAME = "uchi_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ?? "uchi-parfume-local-dev-secret-2026-uchi-parfume-key";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  role: UserRole;
  activeBranchId: string | null;
  rememberMe: boolean;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const expiresIn = payload.rememberMe ? "30d" : "1d";
  return new SignJWT({
    userId: payload.userId,
    role: payload.role,
    activeBranchId: payload.activeBranchId,
    rememberMe: payload.rememberMe,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId !== "string" || (payload.role !== "ADMIN" && payload.role !== "KARYAWAN")) {
      return null;
    }
    return {
      userId: payload.userId,
      role: payload.role,
      activeBranchId: typeof payload.activeBranchId === "string" ? payload.activeBranchId : null,
      rememberMe: Boolean(payload.rememberMe),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: payload.rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

export interface AuthenticatedContext {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    avatarUrl: string | null;
  };
  activeBranchId: string | null;
  rememberMe: boolean;
  branches: Array<{ id: string; name: string; address: string }>;
}

export async function getAuthContext(): Promise<AuthenticatedContext | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findFirst({
    where: { id: session.userId, deletedAt: null },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarUrl: true,
      branches: {
        include: {
          branch: {
            select: { id: true, name: true, address: true },
          },
        },
      },
    },
  });

  if (!user) return null;

  let branches = user.branches.map((ub) => ub.branch);
  if (user.role === "ADMIN") {
    branches = await prisma.branch.findMany({
      select: { id: true, name: true, address: true },
      orderBy: { name: "asc" },
    });
  }

  let activeBranchId = session.activeBranchId;
  if (activeBranchId && !branches.some((b) => b.id === activeBranchId)) {
    activeBranchId = null;
  }
  if (!activeBranchId && user.role === "ADMIN" && branches.length > 0) {
    activeBranchId = branches[0].id;
  }
  if (!activeBranchId && user.role === "KARYAWAN" && branches.length === 1) {
    activeBranchId = branches[0].id;
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
    },
    activeBranchId,
    rememberMe: session.rememberMe,
    branches,
  };
}
