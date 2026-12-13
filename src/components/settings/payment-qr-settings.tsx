"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ReasonDialog } from "@/components/common/reason-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { settingsApi } from "@/lib/api/endpoints";
import type { PlatformSettings } from "@/lib/api/types";
import { qk } from "@/lib/query-keys";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

function readImageDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Couldn't read this image"));
    reader.onerror = () => reject(new Error("Couldn't read this image"));
    reader.readAsDataURL(file);
  });
}

export function PaymentQrSettings({ settings }: { settings: PlatformSettings }) {
  const queryClient = useQueryClient();
  const qrQuery = useQuery({ queryKey: qk.paymentQr, queryFn: settingsApi.paymentQrGet, staleTime: 5 * 60_000 });
  const currentImage = qrQuery.data?.imageDataUrl ?? null;
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [intent, setIntent] = useState<"upload" | "remove" | null>(null);
  const nextImage = intent === "remove" ? null : selectedImage;

  return (
    <>
      <Card className="mb-3 gap-3 p-4">
        <div>
          <h2 className="font-semibold">Token request payment QR</h2>
          <p className="text-sm text-muted-foreground">Players scan this QR to pay and attach their payment screenshot. PNG, JPEG or WebP up to 2 MB.</p>
        </div>
        {selectedImage || currentImage ? (
          <img src={selectedImage ?? currentImage ?? ""} alt="Payment QR preview" className="max-h-64 w-fit rounded-lg border object-contain" />
        ) : qrQuery.isPending && settings.paymentQrConfigured ? (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Loading saved QR…</p>
        ) : qrQuery.isError ? (
          <p className="rounded-lg border border-dashed p-4 text-sm text-destructive">Could not load the saved QR. Retry by reloading settings.</p>
        ) : (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No payment QR uploaded.</p>
        )}
        <div className="grid max-w-xl gap-1.5">
          <Label htmlFor="payment-qr-upload">Upload QR image</Label>
          <Input
            id="payment-qr-upload"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (!file) return;
              if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
                event.currentTarget.value = "";
                toast.error("Choose a PNG, JPEG or WebP image up to 2 MB");
                return;
              }
              void readImageDataUrl(file).then((image) => {
                setSelectedImage(image);
                setFileName(file.name);
              }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Couldn't read this image"));
            }}
          />
          {fileName && <p className="text-xs text-muted-foreground">Selected: {fileName}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={!selectedImage} onClick={() => setIntent("upload")}>Save payment QR</Button>
          {settings.paymentQrConfigured && <Button variant="outline" onClick={() => setIntent("remove")}>Remove QR</Button>}
        </div>
      </Card>
      {intent && (
        <ReasonDialog
          open
          onOpenChange={(open) => !open && setIntent(null)}
          title={intent === "upload" ? "Save payment QR?" : "Remove payment QR?"}
          description={intent === "upload" ? "The new QR will appear in the player token request form." : "Players will no longer be able to submit token payment requests until another QR is uploaded."}
          confirmLabel={intent === "upload" ? "Save QR" : "Remove QR"}
          destructive={intent === "remove"}
          success={intent === "upload" ? "Payment QR saved" : "Payment QR removed"}
          onConfirm={(reason) => settingsApi.paymentQr(nextImage, reason)}
          onDone={() => {
            setIntent(null);
            setSelectedImage(null);
            setFileName("");
            void queryClient.invalidateQueries({ queryKey: qk.settings });
            void queryClient.invalidateQueries({ queryKey: qk.paymentQr });
          }}
        />
      )}
    </>
  );
}
