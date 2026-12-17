import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { KeyRound, LoaderCircle, Mail, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/settings")({
  ssr: false,
  head: () => ({ meta: [{ title: "Settings | CyberExam Academy" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useAuth();
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const joined = user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—";

  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Password updated.");
      setNewPassword("");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your account details and security."
      />

      <section className="rounded-2xl border bg-card p-6 shadow-card">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Mail className="size-5 text-primary" /> Account details
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Email address</dt>
            <dd className="mt-1 truncate text-sm font-semibold">{user?.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Member since</dt>
            <dd className="mt-1 text-sm font-semibold">{joined}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">User ID</dt>
            <dd className="mt-1 truncate font-mono text-xs">{user?.id ?? "—"}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border bg-card p-6 shadow-card">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <KeyRound className="size-5 text-primary" /> Change password
        </h2>
        <form onSubmit={(event) => void updatePassword(event)} className="mt-4 max-w-sm space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="At least 8 characters"
            />
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? <LoaderCircle className="animate-spin" /> : <ShieldCheck />}
            Update password
          </Button>
        </form>
      </section>
    </div>
  );
}
