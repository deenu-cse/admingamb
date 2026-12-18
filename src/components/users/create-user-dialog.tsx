"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Eye, EyeOff, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/common/select-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMe } from "@/hooks/use-auth";
import { ApiError, errorMessage } from "@/lib/api/client";
import { usersApi } from "@/lib/api/endpoints";
import type { UserDetail } from "@/lib/api/types";
import { formatTokens } from "@/lib/format";

/** The server's rules, checked here first so the form says what's wrong before sending. */
export function passwordProblem(p: string): string | null {
  if (p.length < 10) return "At least 10 characters";
  if (p.length > 128) return "At most 128 characters";
  if (!/[a-z]/.test(p)) return "Needs a lowercase letter";
  if (!/[A-Z]/.test(p)) return "Needs an uppercase letter";
  if (!/\d/.test(p)) return "Needs a digit";
  if (!/[^A-Za-z0-9]/.test(p)) return "Needs a symbol";
  return null;
}

const SETS = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "!@#$%&*?"];

/** A 14-character password with every kind of character, from the browser's secure random source. */
export function generatePassword(length = 14): string {
  const all = SETS.join("");
  const rand = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0]! % n;
  const chars = SETS.map((s) => s[rand(s.length)]!);
  while (chars.length < length) chars.push(all[rand(all.length)]!);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = rand(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Created({ detail, password, onClose }: { detail: UserDetail; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const details = `Email: ${detail.user.email}\nPassword: ${password}`;
  return (
    <>
      <DialogHeader>
        <DialogTitle>Account created</DialogTitle>
        <DialogDescription>
          {detail.user.name} can sign in now{detail.wallet ? ` and has ${formatTokens(detail.wallet.available)} tokens to start` : ""}. Share these details with them privately. The password isn&apos;t shown again.
        </DialogDescription>
      </DialogHeader>
      <pre className="tabular rounded-lg border bg-muted px-3 py-2 text-sm whitespace-pre-wrap" aria-label="Sign-in details">
        {details}
      </pre>
      <DialogFooter className="gap-2">
        <Button
          variant="outline"
          onClick={() => {
            void navigator.clipboard.writeText(details).then(
              () => setCopied(true),
              () => toast.error("Couldn't copy. Select the text and copy it by hand."),
            );
          }}
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied ? "Copied" : "Copy details"}
        </Button>
        <Button asChild onClick={onClose}>
          <Link href={`/users/${detail.user.id}`}>Open their page</Link>
        </Button>
      </DialogFooter>
    </>
  );
}

/** Opens an account for someone. A player gets a wallet and the welcome bonus, as if they'd signed up. */
export function CreateUserDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reference, setReference] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [role, setRole] = useState<"user" | "admin">("user");
  const [touched, setTouched] = useState(false);

  const create = useMutation({
    mutationFn: () => usersApi.create({ name: name.trim(), email: email.trim(), password, role, reference: reference.trim() }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["users", "list"] }),
    onError: (err) => {
      if (!(err instanceof ApiError && err.code === "EMAIL_TAKEN")) toast.error(errorMessage(err));
    },
  });

  const problems = {
    name: name.trim().length < 2 ? "Enter a name (2 characters or more)" : null,
    email: EMAIL.test(email.trim()) ? null : "Enter a valid email",
    password: passwordProblem(password),
    reference: reference.trim().length < 2 ? "Enter who referred this user or another reference" : null,
  };
  const emailTaken = create.error instanceof ApiError && create.error.code === "EMAIL_TAKEN";
  const valid = !problems.name && !problems.email && !problems.password;

  const close = (next: boolean) => {
    if (create.isPending) return;
    onOpenChange(next);
    if (!next) {
      setName("");
      setEmail("");
      setReference("");
      setPassword("");
      setRole("user");
      setTouched(false);
      setShow(false);
      create.reset();
    }
  };
  const err = (key: keyof typeof problems) => (touched ? problems[key] : null);

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        {create.data ? (
          <Created detail={create.data} password={password} onClose={() => close(false)} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Add a user</DialogTitle>
              <DialogDescription>They sign in with this email and password. A player starts with the welcome bonus; add more tokens from their page.</DialogDescription>
            </DialogHeader>
            <form
              className="grid gap-3"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                setTouched(true);
                if (valid && !create.isPending) create.mutate();
              }}
            >
              <div className="grid gap-1.5">
                <Label htmlFor="new-user-name">Name</Label>
                <Input id="new-user-name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(err("name"))} maxLength={60} />
                {err("name") && <p className="text-xs text-destructive">{err("name")}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="new-user-email">Email</Label>
                <Input
                  id="new-user-email"
                  type="email"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailTaken) create.reset();
                  }}
                  aria-invalid={Boolean(err("email")) || emailTaken}
                />
                {emailTaken ? <p className="text-xs text-destructive">An account with this email already exists.</p> : err("email") && <p className="text-xs text-destructive">{err("email")}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="new-user-reference">Reference</Label>
                <Input id="new-user-reference" autoComplete="off" maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Referred by, campaign or source" aria-invalid={Boolean(err("reference"))} />
                {err("reference") && <p className="text-xs text-destructive">{err("reference")}</p>}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="new-user-password">Password</Label>
                <div className="flex gap-1.5">
                  <Input id="new-user-password" type={show ? "text" : "password"} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={Boolean(err("password"))} className="tabular" />
                  <Button type="button" variant="outline" size="icon" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((s) => !s)}>
                    {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setPassword(generatePassword());
                      setShow(true);
                    }}
                  >
                    <RefreshCw className="size-3.5" aria-hidden /> Generate
                  </Button>
                </div>
                {err("password") ? (
                  <p className="text-xs text-destructive">{err("password")}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">10+ characters with upper and lower case, a digit and a symbol.</p>
                )}
              </div>
              {me?.role === "superadmin" && (
                <SelectField
                  label="Account type"
                  value={role}
                  onChange={(v) => setRole(v === "admin" ? "admin" : "user")}
                  options={[
                    { value: "user", label: "Player" },
                    { value: "admin", label: "Admin (dashboard access, no wallet)" },
                  ]}
                />
              )}
              <DialogFooter>
                <Button type="button" variant="ghost" disabled={create.isPending} onClick={() => close(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={create.isPending || (touched && !valid)}>
                  {create.isPending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
                  Create account
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
