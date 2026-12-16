import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkLoginRateLimit, recordSuccessfulLogin } from "@/lib/login-rate-limit";

const cookieName = "drpranjal_admin_session";
const sessionDurationSeconds = 60 * 60 * 8;

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be configured before using the superadmin dashboard.`);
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

function credentialVersion() {
  return createHmac("sha256", requiredEnv("ADMIN_SESSION_SECRET"))
    .update(requiredEnv("SUPERADMIN_PASSWORD"))
    .digest("base64url");
}

async function validSession(token: string | undefined) {
  if (!token) {
    return false;
  }

  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(sign(payload), signature)) {
    return false;
  }

  const [email, expires, version] = Buffer.from(payload, "base64url").toString().split("|");
  await io();
  return (
    Boolean(email) &&
    email === process.env.SUPERADMIN_EMAIL &&
    version === credentialVersion() &&
    Number(expires) > Math.floor(Date.now() / 1000)
  );
}

export async function requireSuperadmin() {
  if (!(await hasValidSuperadminSession())) {
    redirect("/admin/login");
  }
}

export async function hasValidSuperadminSession() {
  const jar = await cookies();
  return validSession(jar.get(cookieName)?.value);
}

export async function signInSuperadmin(
  email: string,
  password: string,
  clientAddress: string,
) {
  const expectedEmail = requiredEnv("SUPERADMIN_EMAIL");
  const expectedPassword = requiredEnv("SUPERADMIN_PASSWORD");
  const secret = requiredEnv("ADMIN_SESSION_SECRET");
  if (expectedPassword.length < 12) {
    throw new Error("SUPERADMIN_PASSWORD must contain at least 12 characters.");
  }
  if (secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters.");
  }

  const rateLimit = await checkLoginRateLimit(clientAddress);
  if (!rateLimit.allowed) {
    return { authenticated: false, retryAfterSeconds: rateLimit.retryAfterSeconds };
  }

  const authenticated =
    safeEqual(email.trim().toLowerCase(), expectedEmail.trim().toLowerCase()) &&
    safeEqual(password, expectedPassword);
  if (!authenticated) {
    return {
      authenticated: false,
      attemptsRemaining: rateLimit.attemptsRemaining,
    };
  }

  await recordSuccessfulLogin(clientAddress);
  const expires = Math.floor(Date.now() / 1000) + sessionDurationSeconds;
  const payload = Buffer.from(
    `${expectedEmail}|${expires}|${credentialVersion()}`,
  ).toString("base64url");
  const jar = await cookies();
  jar.set(cookieName, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: sessionDurationSeconds,
  });
  return { authenticated: true };
}

export async function signOutSuperadmin() {
  const jar = await cookies();
  jar.set(cookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: 0,
  });
}
