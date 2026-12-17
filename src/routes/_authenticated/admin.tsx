import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, ShieldBan, ShieldCheck, Users } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  adminDeleteUser,
  getAdminOverview,
  setUserAdminRole,
  type AdminOverview,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) =>
    context.queryClient
      .ensureQueryData({
        queryKey: ["admin-overview"],
        queryFn: () => getAdminOverview(),
        retry: false,
      })
      .catch(() => null),
  head: () => ({ meta: [{ title: "Admin | CyberExam Academy" }] }),
  component: AdminPage,
});

const statCards = (data: AdminOverview) => [
  { label: "Total users", value: data.totalUsers },
  { label: "Exam attempts", value: data.totalAttempts },
  { label: "Submitted exams", value: data.submittedAttempts },
  { label: "Average score", value: `${data.averageScore}%` },
];

function AdminPage() {
  const {
    data,
    isError,
    error: queryError,
  } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => getAdminOverview(),
    retry: false,
  });
  const notAdmin = isError && /forbidden/i.test(queryError?.message ?? "");
  const setupIssue = isError && !notAdmin;
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });

  const roleMutation = useMutation({
    mutationFn: (input: { userId: string; role: "admin" | "superadmin" | "none" }) =>
      setUserAdminRole({ data: input }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (err: Error) => setError(err.message),
    onSettled: () => setBusyUserId(null),
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: string) => adminDeleteUser({ data: { userId } }),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (err: Error) => setError(err.message),
    onSettled: () => setBusyUserId(null),
  });

  function act(userId: string, fn: () => void) {
    setBusyUserId(userId);
    fn();
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Restricted area"
        title="Admin control panel"
        description="Manage user accounts, grant admin privileges and monitor platform-wide exam activity."
      />

      {notAdmin && (
        <div className="rounded-2xl border bg-card p-6 shadow-card">
          <div className="flex items-center gap-3">
            <ShieldBan className="size-5 text-destructive" />
            <h2 className="text-lg font-bold">Access denied</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Your account does not have admin privileges. Ask an existing admin to promote you, or
            insert your user id into the <code>admin_users</code> table in the Supabase dashboard
            (see <code>supabase/admin-setup.sql</code>).
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      )}

      {setupIssue && (
        <div className="rounded-2xl border bg-card p-6 shadow-card">
          <div className="flex items-center gap-3">
            <ShieldBan className="size-5 text-warning-foreground" />
            <h2 className="text-lg font-bold">Admin setup incomplete</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            The server could not load admin data ({queryError?.message ?? "unknown error"}). Most
            likely the <code>admin_users</code> table does not exist yet — run{" "}
            <code>supabase/admin-setup.sql</code> in the Supabase SQL editor, then reload.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      )}

      {!notAdmin && !setupIssue && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data ? (
              statCards(data).map((stat) => (
                <div key={stat.label} className="rounded-2xl border bg-card p-5 shadow-card">
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  <p className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                    {stat.value}
                  </p>
                </div>
              ))
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin" />
                Loading overview…
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <section className="rounded-2xl border bg-card shadow-card">
            <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold">Users & privileges</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Grant or revoke admin access, or remove accounts entirely.
                </p>
              </div>
              <Users className="size-5 text-muted-foreground" />
            </div>
            <div className="divide-y">
              {data?.users.map((user) => (
                <div
                  key={user.userId}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold">{user.email}</p>
                      {user.role === "superadmin" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive">
                          <ShieldCheck className="size-3" /> Super admin
                        </span>
                      )}
                      {user.role === "admin" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                          <ShieldCheck className="size-3" /> Admin
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
                      {user.lastSignInAt
                        ? ` · Last sign-in ${new Date(user.lastSignInAt).toLocaleDateString()}`
                        : " · Never signed in"}
                      {" · "}
                      {user.attemptCount} attempt{user.attemptCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {busyUserId === user.userId && (
                      <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyUserId !== null}
                      onClick={() =>
                        act(user.userId, () =>
                          roleMutation.mutate({
                            userId: user.userId,
                            role: user.role === "superadmin" ? "admin" : "superadmin",
                          }),
                        )
                      }
                    >
                      <ShieldCheck />
                      {user.role === "superadmin"
                        ? "Demote to admin"
                        : user.role === "admin"
                          ? "Make superadmin"
                          : "Make superadmin"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyUserId !== null}
                      onClick={() =>
                        act(user.userId, () =>
                          roleMutation.mutate({
                            userId: user.userId,
                            role: user.isAdmin ? "none" : "admin",
                          }),
                        )
                      }
                    >
                      {user.isAdmin ? <ShieldBan /> : <ShieldCheck />}
                      {user.isAdmin ? "Revoke" : "Make admin"}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={busyUserId !== null}
                      onClick={() => {
                        if (confirm(`Delete ${user.email}? This cannot be undone.`))
                          act(user.userId, () => deleteMutation.mutate(user.userId));
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <p className="text-xs text-muted-foreground">
        Need your own admin badge? Run the SQL in <code>supabase/admin-setup.sql</code> with your
        user id, or ask an existing admin to promote you.{" "}
        <Link to="/dashboard" className="underline">
          Back to dashboard
        </Link>
      </p>
    </div>
  );
}
