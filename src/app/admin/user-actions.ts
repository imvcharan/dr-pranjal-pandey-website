"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSuperadmin } from "@/lib/admin-auth";
import {
  createManagedAdminUser,
  updateManagedAdminUser,
} from "@/lib/admin-users";
import { getDatabaseFailureMessage } from "@/lib/mysql";

export type AdminUserActionState = { error?: string };

export async function createAdminUserAction(
  _previousState: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const actor = await requireSuperadmin();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return { error: "Enter a valid email address." };
  }
  if (password.length < 12 || password.length > 128) {
    return { error: "Use a password between 12 and 128 characters." };
  }
  try {
    await createManagedAdminUser(email, password, actor.email);
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ER_DUP_ENTRY"
    ) {
      return { error: "An admin account already exists for that email." };
    }
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : undefined;
      console.error("Admin account creation database failure:", code ?? "unknown database error");
      return { error: `Could not create the account. ${databaseMessage}` };
    }
    throw error;
  }
  revalidatePath("/admin/users");
  redirect("/admin/users?notice=user-created");
}

export async function setAdminUserActiveAction(formData: FormData) {
  const actor = await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "");
  if (!/^[\da-f-]{36}$/i.test(id) || !["true", "false"].includes(active)) {
    throw new Error("Invalid admin account update.");
  }
  let updated: boolean;
  try {
    updated = await updateManagedAdminUser(id, { active: active === "true" }, actor.email);
  } catch (error) {
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : undefined;
      console.error("Admin account status database failure:", code ?? "unknown database error");
      redirect("/admin/users?error=database");
    }
    throw error;
  }
  revalidatePath("/admin/users");
  if (!updated) {
    redirect("/admin/users?error=user-not-found");
  }
  redirect(`/admin/users?notice=${active === "true" ? "user-activated" : "user-deactivated"}`);
}

export async function resetAdminUserPasswordAction(formData: FormData) {
  const actor = await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!/^[\da-f-]{36}$/i.test(id) || password.length < 12 || password.length > 128) {
    throw new Error("Use a valid account and a password between 12 and 128 characters.");
  }
  let updated: boolean;
  try {
    updated = await updateManagedAdminUser(id, { password }, actor.email);
  } catch (error) {
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : undefined;
      console.error("Admin account password database failure:", code ?? "unknown database error");
      redirect("/admin/users?error=database");
    }
    throw error;
  }
  revalidatePath("/admin/users");
  if (!updated) {
    redirect("/admin/users?error=user-not-found");
  }
  redirect("/admin/users?notice=password-reset");
}
