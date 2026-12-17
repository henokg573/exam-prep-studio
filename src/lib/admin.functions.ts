import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Check a user's admin role from the `admin_users` table. null = not admin. */
export async function getAdminRole(userId: string): Promise<"admin" | "superadmin" | null> {
  const { data, error } = await supabaseAdmin
    .from("admin_users")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data.role === "superadmin" ? "superadmin" : "admin";
}

export async function isAdminUser(userId: string): Promise<boolean> {
  return (await getAdminRole(userId)) !== null;
}

export type AdminUserRow = {
  userId: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  isAdmin: boolean;
  role: "admin" | "superadmin" | null;
  attemptCount: number;
};

export type AdminOverview = {
  totalUsers: number;
  totalAttempts: number;
  submittedAttempts: number;
  averageScore: number;
  users: AdminUserRow[];
};

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!(await isAdminUser(context.userId))) {
      throw new Error("Forbidden: admin access required");
    }

    // List auth users via the service-role admin API.
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });
    if (authError) throw new Error("Unable to list users.");

    const { count: attemptCount, error: attemptError } = await supabaseAdmin
      .from("exam_attempts")
      .select("id", { count: "exact", head: true });
    if (attemptError) throw new Error("Unable to count attempts.");

    const { count: submittedCount, error: submittedError } = await supabaseAdmin
      .from("exam_attempts")
      .select("id", { count: "exact", head: true })
      .eq("status", "submitted");
    if (submittedError) throw new Error("Unable to count submitted attempts.");

    const { data: scoreRows, error: scoreError } = await supabaseAdmin
      .from("exam_attempts")
      .select("score")
      .eq("status", "submitted");
    if (scoreError) throw new Error("Unable to load scores.");

    const scores = (scoreRows ?? [])
      .map((row) => row.score)
      .filter((score): score is number => typeof score === "number");
    const averageScore = scores.length
      ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
      : 0;

    // Attempt counts per user.
    const { data: perUser, error: perUserError } = await supabaseAdmin
      .from("exam_attempts")
      .select("user_id");
    const attemptTotals = new Map<string, number>();
    if (!perUserError) {
      for (const row of perUser ?? []) {
        attemptTotals.set(row.user_id, (attemptTotals.get(row.user_id) ?? 0) + 1);
      }
    }

    const roleMap = new Map<string, "admin" | "superadmin">();
    const { data: adminRows, error: adminError } = await supabaseAdmin
      .from("admin_users")
      .select("user_id, role");
    if (!adminError) {
      for (const row of adminRows ?? []) {
        roleMap.set(row.user_id, row.role === "superadmin" ? "superadmin" : "admin");
      }
    }

    const users: AdminUserRow[] = (authData?.users ?? []).map((user) => ({
      userId: user.id,
      email: user.email ?? "(no email)",
      createdAt: user.created_at ?? "",
      lastSignInAt: user.last_sign_in_at ?? null,
      isAdmin: roleMap.has(user.id),
      role: roleMap.get(user.id) ?? null,
      attemptCount: attemptTotals.get(user.id) ?? 0,
    }));

    return {
      totalUsers: users.length,
      totalAttempts: attemptCount ?? 0,
      submittedAttempts: submittedCount ?? 0,
      averageScore,
      users,
    } satisfies AdminOverview;
  });

const roleInputSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["admin", "superadmin", "none"]),
});

export const setUserAdminRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => roleInputSchema.parse(input))
  .handler(async ({ context, data }) => {
    const actorRole = await getAdminRole(context.userId);
    if (actorRole === null) {
      throw new Error("Forbidden: admin access required");
    }
    if (data.role === "superadmin" && actorRole !== "superadmin") {
      throw new Error("Only a superadmin can grant the superadmin role.");
    }
    if (data.userId === context.userId && data.role === "none" && actorRole === "superadmin") {
      throw new Error("The last superadmin cannot remove their own access.");
    }

    if (data.role === "none") {
      const { error } = await supabaseAdmin.from("admin_users").delete().eq("user_id", data.userId);
      if (error) throw new Error("Unable to revoke admin role.");
    } else {
      const { error } = await supabaseAdmin
        .from("admin_users")
        .upsert({ user_id: data.userId, role: data.role });
      if (error) throw new Error("Unable to set admin role.");
    }
    return { ok: true };
  });

const deleteUserSchema = z.object({ userId: z.string().uuid() });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => deleteUserSchema.parse(input))
  .handler(async ({ context, data }) => {
    if (!(await isAdminUser(context.userId))) {
      throw new Error("Forbidden: admin access required");
    }
    if (data.userId === context.userId) {
      throw new Error("You cannot delete your own account from the admin panel.");
    }
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error("Unable to delete user.");
    return { ok: true };
  });
