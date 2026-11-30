export type AuthUser = {
  id: string;
  email: string;
  name: string;
  phone?: string;
  emailVerified: boolean;
};

export type AuthSession = {
  sessionId: string;
  userId: string;
  expiresAt: string;
  source: "fixture" | "api";
};

export type AuthResult =
  | { ok: true; user: AuthUser; session: AuthSession }
  | {
      ok: false;
      code: "invalid_credentials" | "validation" | "exists" | "expired" | "unavailable" | "failed";
      message: string;
      fieldErrors?: Record<string, string>;
    };

export type PasswordResetRequestResult =
  | { ok: true; message: string; /** Fixture-only reset token for demo UI — never email secrets in prod */ demoResetToken?: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };
