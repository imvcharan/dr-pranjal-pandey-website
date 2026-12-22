import { createHash, timingSafeEqual } from "node:crypto";
import { purgeExpiredClosedAppointments } from "@/lib/appointment-data";

function isAuthorized(request: Request, secret: string) {
  const authorization = request.headers.get("authorization") ?? "";
  const supplied = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  const expectedDigest = createHash("sha256").update(secret).digest();
  const suppliedDigest = createHash("sha256").update(supplied).digest();
  return timingSafeEqual(expectedDigest, suppliedDigest);
}

export async function POST(request: Request) {
  const secret = process.env.APPOINTMENT_RETENTION_SECRET;
  if (!secret || secret.length < 32) {
    return Response.json(
      { error: "Appointment retention cleanup is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!isAuthorized(request, secret)) {
    return Response.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const deletedCount = await purgeExpiredClosedAppointments("system:appointment-retention");
    return Response.json(
      { deletedCount },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Scheduled appointment retention cleanup failed:", error);
    return Response.json(
      { error: "Appointment retention cleanup failed." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
