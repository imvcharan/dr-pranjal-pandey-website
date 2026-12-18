import {
  createHmac,
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkLoginRateLimit, recordSuccessfulLogin } from "@/lib/login-rate-limit";
import { recordAdminActivity } from "@/lib/admin-audit";
import { getMysqlPool } from "@/lib/mysql";

const cookieName = "drpranjal_admin_session";
const sessionDurationSeconds = 60 * 60 * 8;
const passwordKeyLength = 64;

export type AdminPrincipal = {
  id: string | null;
  email: string;
  role: "SUPERADMIN" | "ADMIN";
  sessionVersion: number;
};

type SessionPayload = {
  kind: "superadmin" | "admin" | "editor";
  id: string | null;
  email: string;
  expires: number;
  version: string | number;
};

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be configured before using the admin workspace.`);
  }
  return value;
}

function safeEqual(first: string, second: string) {
  const firstHash = createHash("sha256").update(first).digest();
  const secondHash = createHash("sha256").update(second).digest();
  return timingSafeEqual(firstHash, secondHash);
}

function sign(payload: string) {
  return createHmac("sha256", requiredEnv("ADMIN_SESSION_SECRET"))
    .update(payload)
    .digest("base64url");
}

function superadminVersion() {
  return createHmac("sha256", requiredEnv("ADMIN_SESSION_SECRET"))
    .update(requiredEnv("SUPERADMIN_PASSWORD"))
    .digest("base64url");
}

function serializeSession(payload: SessionPayload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

function setSession(token: string) {
  return cookies().then((jar) => jar.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: sessionDurationSeconds,
  }));
}

export function hashAdminPassword(password: string) {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, passwordKeyLength);
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export function verifyAdminPassword(password: string, encoded: string) {
  const [algorithm, saltValue, keyValue] = encoded.split("$");
  if (algorithm !== "scrypt" || !saltValue || !keyValue) {
    return false;
  }
  const salt = Buffer.from(saltValue, "base64url");
  const expected = Buffer.from(keyValue, "base64url");
  if (salt.length !== 16 || expected.length !== passwordKeyLength) {
    return false;
  }
  const actual = scryptSync(password, salt, passwordKeyLength);
  return timingSafeEqual(actual, expected);
}

async function validSession(token: string | undefined): Promise<AdminPrincipal | null> {
  if (!token) {
    return null;
  }
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature || !safeEqual(sign(encoded), signature)) {
    return null;
  }

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  await io();
  if (
    !payload.email ||
    !Number.isSafeInteger(payload.expires) ||
    payload.expires <= Math.floor(Date.now() / 1000)
  ) {
    return null;
  }

  if (payload.kind === "superadmin") {
    if (
      payload.email !== process.env.SUPERADMIN_EMAIL ||
      payload.version !== superadminVersion()
    ) {
      return null;
    }
    return { id: null, email: payload.email, role: "SUPERADMIN", sessionVersion: 0 };
  }

  if (
    (payload.kind !== "admin" && payload.kind !== "editor") ||
    !payload.id ||
    !Number.isSafeInteger(payload.version)
  ) {
    return null;
  }

  const [rows] = await getMysqlPool().execute<Array<RowDataPacket & {
    email: string;
    role: "ADMIN" | "EDITOR";
    active: number | boolean;
    session_version: number;
  }>>(
    "SELECT email, role, active, session_version FROM admin_users WHERE id = ? LIMIT 1",
    [payload.id],
  );
  const user = rows[0];
  if (
    !user ||
    !user.active ||
    (user.role !== "ADMIN" && user.role !== "EDITOR") ||
    user.email !== payload.email ||
    Number(user.session_version) !== payload.version
  ) {
    return null;
  }
  return {
    id: payload.id,
    email: user.email,
    role: "ADMIN",
    sessionVersion: Number(user.session_version),
  };
}

export async function getCurrentAdmin(): Promise<AdminPrincipal | null> {
  const jar = await cookies();
  return validSession(jar.get(cookieName)?.value);
}

export async function requireAdmin() {
  const user = await getCurrentAdmin();
  if (!user) {
    redirect("/admin/login");
  }
  return user;
}

export async function signInAdmin(
  email: string,
  password: string,
  clientAddress: string,
) {
  const expectedEmail = requiredEnv("SUPERADMIN_EMAIL");
  const expectedPassword = requiredEnv("SUPERADMIN_PASSWORD");
  const secret = requiredEnv("ADMIN_SESSION_SECRET");
  if (expectedPassword.length < 8) {
    throw new Error("SUPERADMIN_PASSWORD must contain at least 8 characters.");
  }
  if (secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters.");
  }

  const rateLimit = await checkLoginRateLimit(clientAddress);
  if (!rateLimit.allowed) {
    return { authenticated: false, retryAfterSeconds: rateLimit.retryAfterSeconds };
  }

  const normalizedEmail = email.trim().toLowerCase();
  let payload: SessionPayload | null = null;
  if (
    safeEqual(normalizedEmail, expectedEmail.trim().toLowerCase()) &&
    safeEqual(password, expectedPassword)
  ) {
    payload = {
      kind: "superadmin",
      id: null,
      email: expectedEmail,
      expires: Math.floor(Date.now() / 1000) + sessionDurationSeconds,
      version: superadminVersion(),
    };
  } else {
    const [rows] = await getMysqlPool().execute<Array<RowDataPacket & {
      id: string;
      email: string;
      password_hash: string;
      role: "ADMIN" | "EDITOR";
      active: number | boolean;
      session_version: number;
    }>>(
      `SELECT id, email, password_hash, role, active, session_version
      FROM admin_users WHERE email_normalized = ? LIMIT 1`,
      [normalizedEmail],
    );
    const user = rows[0];
    if (
      user?.active &&
      (user.role === "ADMIN" || user.role === "EDITOR") &&
      verifyAdminPassword(password, user.password_hash)
    ) {
      payload = {
        kind: "admin",
        id: user.id,
        email: user.email,
        expires: Math.floor(Date.now() / 1000) + sessionDurationSeconds,
        version: Number(user.session_version),
      };
    }
  }

  if (!payload) {
    return { authenticated: false, attemptsRemaining: rateLimit.attemptsRemaining };
  }

  await recordSuccessfulLogin(clientAddress);
  await recordAdminActivity(
    payload.email,
    "LOGIN_SUCCESS",
    "ADMIN_SESSION",
    payload.id,
    { role: payload.kind === "superadmin" ? "SUPERADMIN" : "ADMIN" },
  );
  await setSession(serializeSession(payload));
  return { authenticated: true };
}

export async function signOutAdmin() {
  const jar = await cookies();
  jar.set(cookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: 0,
  });
}
