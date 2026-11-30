import {
  AUTH_SESSION_KEY,
  AUTH_USERS_KEY,
  SESSION_TTL_MS,
  mobileAuthEnabled,
} from "@/config/auth";
import { createSalt, hashPassword, verifyPassword } from "@/lib/password";
import type {
  AuthResult,
  AuthSession,
  AuthUser,
  PasswordResetRequestResult,
} from "@/types/auth";

type FixtureUserRecord = {
  id: string;
  email: string;
  name: string;
  phone?: string;
  salt: string;
  passwordHash: string;
  emailVerified: boolean;
  resetToken?: string;
  resetExpiresAt?: string;
};

function readUsers(): FixtureUserRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(AUTH_USERS_KEY);
    return raw ? (JSON.parse(raw) as FixtureUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: FixtureUserRecord[]) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

function readSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

function writeSession(session: AuthSession | null) {
  if (typeof window === "undefined") return;
  if (!session) {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    return;
  }
  sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

function toPublicUser(record: FixtureUserRecord): AuthUser {
  return {
    id: record.id,
    email: record.email,
    name: record.name,
    phone: record.phone,
    emailVerified: record.emailVerified,
  };
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Development auth adapter.
 * Simulates backend email/password sessions with opaque session ids in sessionStorage.
 * Production must use Laravel Sanctum (httpOnly cookies) — never store JWTs/passwords in localStorage.
 */
export async function registerWithEmail(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<AuthResult> {
  await new Promise((r) => setTimeout(r, 200));
  const fieldErrors: Record<string, string> = {};
  if (input.name.trim().length < 2) fieldErrors.name = "Enter your name.";
  if (!validateEmail(input.email)) fieldErrors.email = "Enter a valid email.";
  if (input.password.length < 8) {
    fieldErrors.password = "Password must be at least 8 characters.";
  }
  if (Object.keys(fieldErrors).length) {
    return { ok: false, code: "validation", message: "Fix the highlighted fields.", fieldErrors };
  }

  const email = input.email.trim().toLowerCase();
  const users = readUsers();
  if (users.some((u) => u.email === email)) {
    return {
      ok: false,
      code: "exists",
      message: "An account with this email already exists.",
      fieldErrors: { email: "Email already registered." },
    };
  }

  const salt = createSalt();
  const passwordHash = await hashPassword(input.password, salt);
  const record: FixtureUserRecord = {
    id: crypto.randomUUID(),
    email,
    name: input.name.trim(),
    phone: input.phone?.trim() || undefined,
    salt,
    passwordHash,
    emailVerified: true,
  };
  writeUsers([record, ...users]);
  return createSessionFor(record);
}

export async function loginWithEmail(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  await new Promise((r) => setTimeout(r, 200));
  if (!validateEmail(input.email) || !input.password) {
    const fieldErrors: Record<string, string> = {};
    if (!validateEmail(input.email)) fieldErrors.email = "Enter a valid email.";
    if (!input.password) fieldErrors.password = "Enter your password.";
    return {
      ok: false,
      code: "validation",
      message: "Enter email and password.",
      fieldErrors,
    };
  }

  const email = input.email.trim().toLowerCase();
  const users = readUsers();
  const record = users.find((u) => u.email === email);
  if (!record || !(await verifyPassword(input.password, record.salt, record.passwordHash))) {
    return {
      ok: false,
      code: "invalid_credentials",
      message: "Email or password is incorrect.",
    };
  }
  return createSessionFor(record);
}

async function createSessionFor(record: FixtureUserRecord): Promise<AuthResult> {
  const session: AuthSession = {
    sessionId: crypto.randomUUID(),
    userId: record.id,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    source: "fixture",
  };
  writeSession(session);
  return { ok: true, user: toPublicUser(record), session };
}

export function logout(): void {
  writeSession(null);
}

export function getSession(): AuthSession | null {
  const session = readSession();
  if (!session) return null;
  if (Date.parse(session.expiresAt) <= Date.now()) {
    writeSession(null);
    return null;
  }
  return session;
}

export function getCurrentUser(): AuthUser | null {
  const session = getSession();
  if (!session) return null;
  const record = readUsers().find((u) => u.id === session.userId);
  return record ? toPublicUser(record) : null;
}

export function isSessionExpired(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return false;
    const session = JSON.parse(raw) as AuthSession;
    return Date.parse(session.expiresAt) <= Date.now();
  } catch {
    return false;
  }
}

export async function requestPasswordReset(
  email: string,
): Promise<PasswordResetRequestResult> {
  await new Promise((r) => setTimeout(r, 200));
  if (!validateEmail(email)) {
    return {
      ok: false,
      message: "Enter a valid email.",
      fieldErrors: { email: "Enter a valid email." },
    };
  }
  const normalized = email.trim().toLowerCase();
  const users = readUsers();
  const record = users.find((u) => u.email === normalized);
  // Always generic success to avoid account enumeration
  const message =
    "If an account exists for that email, password reset instructions were sent (fixture).";
  if (!record) return { ok: true, message };

  const demoResetToken = crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  record.resetToken = demoResetToken;
  record.resetExpiresAt = new Date(Date.now() + 1000 * 60 * 30).toISOString();
  writeUsers(users.map((u) => (u.id === record.id ? record : u)));
  return {
    ok: true,
    message,
    demoResetToken, // exposed only in fixture UI for local QA — not production email content
  };
}

export async function resetPasswordWithToken(input: {
  email: string;
  token: string;
  password: string;
}): Promise<AuthResult> {
  await new Promise((r) => setTimeout(r, 200));
  const fieldErrors: Record<string, string> = {};
  if (!validateEmail(input.email)) fieldErrors.email = "Enter a valid email.";
  if (!input.token.trim()) fieldErrors.token = "Enter the reset token.";
  if (input.password.length < 8) {
    fieldErrors.password = "Password must be at least 8 characters.";
  }
  if (Object.keys(fieldErrors).length) {
    return { ok: false, code: "validation", message: "Fix the highlighted fields.", fieldErrors };
  }

  const users = readUsers();
  const record = users.find((u) => u.email === input.email.trim().toLowerCase());
  if (
    !record ||
    !record.resetToken ||
    record.resetToken !== input.token.trim() ||
    !record.resetExpiresAt ||
    Date.parse(record.resetExpiresAt) <= Date.now()
  ) {
    return {
      ok: false,
      code: "expired",
      message: "Reset link is invalid or expired. Request a new one.",
    };
  }

  const salt = createSalt();
  record.salt = salt;
  record.passwordHash = await hashPassword(input.password, salt);
  record.resetToken = undefined;
  record.resetExpiresAt = undefined;
  writeUsers(users.map((u) => (u.id === record.id ? record : u)));
  return createSessionFor(record);
}

/** Mobile OTP is capability-gated — unavailable unless backend flag is on. */
export async function startMobileOtp(phone: string): Promise<AuthResult> {
  void phone;
  if (!mobileAuthEnabled()) {
    return {
      ok: false,
      code: "unavailable",
      message:
        "Mobile OTP sign-in is disabled until the backend auth provider supports it.",
    };
  }
  return {
    ok: false,
    code: "unavailable",
    message: "OTP provider is configured but not wired in this phase.",
  };
}
