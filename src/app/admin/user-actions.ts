"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, signOutAdmin } from "@/lib/admin-auth";
import {
  changeOwnAdminPassword,
  createManagedAdminUser,
  updateManagedAdminUser,
} from "@/lib/admin-users";
import { getDatabaseFailureMessage } from "@/lib/mysql";

export type AdminUserActionState = { error?: string };
export type AdminPasswordActionState = { error?: string };

export async function changeOwnAdminPasswordAction(
  _previousState: AdminPasswordActionState,
  formData: FormData,
): Promise<AdminPasswordActionState> {
  const actor = await requireAdmin();
  if (!actor.id) {
    return {
      error: "The Superadmin password is managed through the deployment environment.",
    };
  }

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  if (!currentPassword || currentPassword.length > 128) {
    return { error: "Enter your current password." };
  }
  if (newPassword.length < 12 || newPassword.length > 128) {
    return { error: "Use a new password between 12 and 128 characters." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "The new passwords do not match." };
  }

  let result: Awaited<ReturnType<typeof changeOwnAdminPassword>>;
  try {
    result = await changeOwnAdminPassword(
      actor.id,
      currentPassword,
      newPassword,
      actor.email,
    );
  } catch (error) {
    const databaseMessage = getDatabaseFailureMessage(error);
    if (databaseMessage) {
      const code = error && typeof error === "object" && "code" in error
        ? error.code
        : undefined;
      console.error("Admin password change database failure:", code ?? "unknown database error");
      return { error: `Could not change your password. ${databaseMessage}` };
    }
    throw error;
  }
  if (result === "invalid-password") {
    return { error: "Your current password is incorrect." };
  }
  if (result === "unavailable") {
    return { error: "This account is no longer active. Sign in again or contact another admin." };
  }

  await signOutAdmin();
  redirect("/admin/login?notice=password-changed");
}

export async function createAdminUserAction(
  _previousState: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const actor = await requireAdmin();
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
  const actor = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "");
  if (!/^[\da-f-]{36}$/i.test(id) || !["true", "false"].includes(active)) {
    throw new Error("Invalid admin account update.");
  }
  if (actor.id === id && active === "false") {
    redirect("/admin/users?error=self-deactivate");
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
  const actor = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!/^[\da-f-]{36}$/i.test(id) || password.length < 12 || password.length > 128) {
    throw new Error("Use a valid account and a password between 12 and 128 characters.");
  }
  if (actor.id === id) {
    redirect("/admin/users?error=self-password-reset");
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
