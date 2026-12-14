"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/common/data-table";
import { ReasonDialog } from "@/components/common/reason-dialog";
import { ErrorState, ListSkeleton } from "@/components/common/states";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { whatsappApi } from "@/lib/api/endpoints";
import type { WhatsAppAdminStatus, WhatsAppMessageStatus, WhatsAppTemplate } from "@/lib/api/types";
import { humanize, relativeTime } from "@/lib/format";
import { qk } from "@/lib/query-keys";

type Tone = "good" | "warn" | "bad" | "muted" | "live";

const MESSAGE_TONE: Record<WhatsAppMessageStatus, Tone> = {
  sending: "muted",
  queued: "muted",
  sent: "live",
  delivered: "good",
  read: "good",
  failed: "bad",
  undelivered: "bad",
  skipped: "warn",
};

const TEMPLATE_TONE: Record<WhatsAppTemplate["status"], Tone> = {
  missing: "warn",
  unsubmitted: "muted",
  received: "live",
  pending: "live",
  approved: "good",
  rejected: "bad",
  paused: "warn",
  disabled: "bad",
};

const MODE_LABEL: Record<WhatsAppAdminStatus["mode"], string> = { off: "Off", sandbox: "Sandbox (Twilio test number)", live: "Live (own sender)" };

/** What a Twilio error code means, for the ones players actually hit. */
const ERROR_HINT: Record<number, string> = {
  63015: "Not joined the sandbox",
  63016: "Outside the 24-hour window",
  63003: "Not on WhatsApp",
  63024: "Not on WhatsApp",
  21211: "Invalid number",
  63018: "Rate limited",
  20003: "Twilio credentials rejected",
};

type Recent = WhatsAppAdminStatus["recent"][number];

const RECENT: Array<Column<Recent>> = [
  { header: "When", cell: (m) => <span className="whitespace-nowrap">{relativeTime(m.createdAt)}</span> },
  { header: "Kind", cell: (m) => humanize(m.kind) },
  { header: "To", cell: (m) => <span className="tabular whitespace-nowrap">{m.to}</span> },
  { header: "Status", cell: (m) => <StatusBadge status={m.status} tone={MESSAGE_TONE[m.status]} /> },
  { header: "Sent as", cell: (m) => (m.via ? humanize(m.via) : "—") },
  {
    header: "Problem",
    cell: (m) =>
      m.errorCode || m.error ? (
        <span className="text-xs text-muted-foreground">
          {m.errorCode ? `${m.errorCode}${ERROR_HINT[m.errorCode] ? `: ${ERROR_HINT[m.errorCode]}` : ""}` : m.error}
        </span>
      ) : (
        "—"
      ),
  },
];

const TEMPLATES: Array<Column<WhatsAppTemplate>> = [
  { header: "Template", cell: (t) => <code className="text-xs">{t.name}</code> },
  { header: "Category", cell: (t) => humanize(t.category.toLowerCase()) },
  { header: "WhatsApp approval", cell: (t) => <StatusBadge status={t.status} tone={TEMPLATE_TONE[t.status]} /> },
  { header: "Note", cell: (t) => <span className="text-xs text-muted-foreground">{t.rejectionReason ?? (t.status === "missing" ? "Not created in Twilio yet" : "")}</span> },
];

function CopyLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-1">
        <code className="min-w-0 truncate rounded bg-muted px-1.5 py-0.5 text-xs">{value}</code>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={`Copy ${label}`}
          onClick={() =>
            void navigator.clipboard.writeText(value).then(
              () => toast.success("Copied"),
              () => toast.error("Could not copy"),
            )
          }
        >
          <Copy />
        </Button>
      </dd>
    </div>
  );
}

type Dialog = { kind: "test" } | { kind: "templates"; submit: boolean } | null;

/** Twilio setup, template approvals and delivery for WhatsApp, with a test message. */
export function WhatsAppPanel() {
  const qc = useQueryClient();
  const phoneId = useId();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [phone, setPhone] = useState("");
  const { data, isPending, error, refetch } = useQuery({ queryKey: qk.whatsapp, queryFn: whatsappApi.status, refetchInterval: 30_000 });
  const refresh = () => void qc.invalidateQueries({ queryKey: qk.whatsapp });

  return (
    <section aria-labelledby="whatsapp-heading" className="grid gap-3">
      <h2 id="whatsapp-heading" className="text-base font-semibold">
        WhatsApp
      </h2>
      {isPending ? (
        <ListSkeleton rows={2} className="h-20" />
      ) : error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : (
        <>
          <Card className="gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <StatusBadge status={data.active ? "active" : "off"} tone={data.active ? "good" : data.configured ? "warn" : "muted"} label={data.active ? "Sending" : data.configured ? "Switched off in Settings" : "Not set up"} />
                <span className="text-muted-foreground">{MODE_LABEL[data.mode]}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!data.configured} onClick={() => setDialog({ kind: "test" })}>
                  Send test message
                </Button>
                <Button size="sm" variant="outline" disabled={!data.setup.accountSid || !data.setup.authToken} onClick={() => setDialog({ kind: "templates", submit: false })}>
                  Create templates
                </Button>
                {data.mode === "live" && (
                  <Button size="sm" onClick={() => setDialog({ kind: "templates", submit: true })}>
                    Submit for approval
                  </Button>
                )}
              </div>
            </div>

            {!data.configured && (
              <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                Set <code>WHATSAPP_MODE</code>, <code>TWILIO_ACCOUNT_SID</code> and <code>TWILIO_AUTH_TOKEN</code> in the API&apos;s environment (see docs/WHATSAPP.md), then restart it.
              </p>
            )}

            <dl className="tabular grid grid-cols-2 gap-x-4 gap-y-2 text-sm md:grid-cols-4">
              <div><dt className="text-xs text-muted-foreground">Account</dt><dd>{data.setup.accountSid ?? "Not set"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Auth token</dt><dd>{data.setup.authToken ? "Set" : "Not set"}{data.setup.apiKey ? " · API key in use" : ""}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Sends from</dt><dd>{data.setup.from}{data.setup.messagingService ? " · Messaging Service" : ""}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Sandbox join code</dt><dd>{data.setup.sandboxJoinCode ?? (data.mode === "sandbox" ? "Not set" : "—")}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Players linked</dt><dd>{data.players.linked.toLocaleString("en-US")}</dd></div>
              <div><dt className="text-xs text-muted-foreground">With alerts on</dt><dd>{data.players.optedIn.toLocaleString("en-US")}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Delivered (24 h)</dt><dd>{(data.last24h.delivered + data.last24h.read).toLocaleString("en-US")} <span className="text-muted-foreground">of {Object.values(data.last24h).reduce((a, b) => a + b, 0)}</span></dd></div>
              <div><dt className="text-xs text-muted-foreground">Failed (24 h)</dt><dd className={data.last24h.failed + data.last24h.undelivered > 0 ? "text-down" : undefined}>{data.last24h.failed + data.last24h.undelivered}</dd></div>
            </dl>

            {data.setup.webhooks ? (
              <dl className="grid gap-2 md:grid-cols-2">
                <CopyLine label="When a message comes in" value={data.setup.webhooks.inbound} />
                <CopyLine label="Status callback URL" value={data.setup.webhooks.status} />
              </dl>
            ) : (
              <p className="text-xs text-muted-foreground">
                Set <code>PUBLIC_API_URL</code> on the API to get the webhook URLs for Twilio (STOP/START replies and delivery receipts).
              </p>
            )}
          </Card>

          {data.templatesError ? (
            <p className="text-sm text-down">Could not read templates from Twilio: {data.templatesError}</p>
          ) : data.templates ? (
            <div className="grid gap-1">
              <DataTable caption="WhatsApp message templates" rows={data.templates} columns={TEMPLATES} rowKey={(t) => t.kind} />
              <p className="text-xs text-muted-foreground">
                {data.mode === "live"
                  ? "Approved templates carry messages outside the 24-hour window. Until then, players only get messages within 24 hours of writing to you."
                  : "The sandbox can't use your own templates: login codes go out with its built-in code template, alerts as normal messages within 24 hours of a player's last message."}
              </p>
            </div>
          ) : null}

          {data.recent.length > 0 && <DataTable caption="Latest WhatsApp messages" rows={data.recent} columns={RECENT} rowKey={(m) => m.id} />}
        </>
      )}

      {dialog?.kind === "test" && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setDialog(null)}
          title="Send a test message"
          description="A short WhatsApp message to check delivery. In the sandbox the number must have joined it; live, it must have written to you in the last 24 hours."
          confirmLabel="Send"
          ready={phone.trim().length >= 6}
          onConfirm={async (reason) => {
            const r = await whatsappApi.test(phone, reason);
            if (r.status === "failed" || r.status === "undelivered" || r.status === "skipped") {
              toast.error(`Not delivered to ${r.to}`, { description: r.errorCode ? `${r.errorCode}${ERROR_HINT[r.errorCode] ? `: ${ERROR_HINT[r.errorCode]}` : ""}` : (r.error ?? undefined) });
            } else {
              toast.success(`Sent to ${r.to}`, { description: `Twilio status: ${r.status}` });
            }
          }}
          onDone={refresh}
        >
          <div className="grid gap-1.5">
            <Label htmlFor={phoneId}>WhatsApp number</Label>
            <Input id={phoneId} type="tel" inputMode="tel" placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </ReasonDialog>
      )}

      {dialog?.kind === "templates" && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setDialog(null)}
          title={dialog.submit ? "Submit templates to WhatsApp?" : "Create the message templates?"}
          description={
            dialog.submit
              ? "Sends every template not yet submitted to WhatsApp for review. Approval usually takes minutes to a day."
              : "Creates any of Gamb's message templates that Twilio doesn't have yet. Nothing is sent to players."
          }
          confirmLabel={dialog.submit ? "Submit" : "Create"}
          success={dialog.submit ? "Templates submitted" : "Templates are in Twilio"}
          onConfirm={(reason) => whatsappApi.templates(dialog.submit, reason)}
          onDone={refresh}
        />
      )}
    </section>
  );
}
