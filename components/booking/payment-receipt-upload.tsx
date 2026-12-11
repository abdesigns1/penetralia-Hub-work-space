"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileUp, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

export function PaymentReceiptUpload({
  reference,
  uploadedAt,
}: {
  reference: string;
  uploadedAt?: string;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function uploadReceipt() {
    if (!file) {
      setError("Select your payment receipt first.");
      return;
    }

    setPending(true);
    setError(null);
    const formData = new FormData();
    formData.set("receipt", file);

    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(reference)}/receipt`, {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to upload your receipt.");
      router.push(`/booking/${encodeURIComponent(reference)}/success`);
      router.refresh();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "Unable to upload your receipt.",
      );
      setPending(false);
    }
  }

  if (uploadedAt) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">Payment receipt submitted</p>
            <p className="mt-1 text-sm leading-6">
              Your receipt is awaiting administrator review. Your booking documents are now ready.
            </p>
          </div>
        </div>
        <Button
          type="button"
          className="bg-brand-yellow text-brand-black mt-4 hover:bg-[#dfb20e]"
          onClick={() => router.push(`/booking/${encodeURIComponent(reference)}/success`)}
        >
          View ticket and invoice
        </Button>
      </div>
    );
  }

  return (
    <div className="border-brand-brown/10 rounded-xl border bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <FileUp className="mt-0.5 size-5 shrink-0 text-[#806300]" />
        <div>
          <h3 className="font-semibold">Upload your payment receipt</h3>
          <p className="text-brand-brown/55 mt-1 text-sm leading-6">
            This is required before you can download your booking ticket and invoice.
          </p>
        </div>
      </div>

      <label className="border-brand-brown/20 hover:border-brand-yellow mt-5 flex cursor-pointer flex-col items-center rounded-xl border border-dashed px-5 py-7 text-center transition">
        <FileUp className="size-6 text-[#806300]" />
        <span className="mt-2 text-sm font-semibold">
          {file ? file.name : "Choose receipt file"}
        </span>
        <span className="text-brand-brown/45 mt-1 text-xs">
          JPG, PNG, WebP, or PDF · Maximum 4 MB
        </span>
        <input
          type="file"
          className="sr-only"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          disabled={pending}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setError(null);
          }}
        />
      </label>

      {error ? (
        <p
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <Button
        type="button"
        className="bg-brand-yellow text-brand-black mt-4 w-full hover:bg-[#dfb20e]"
        disabled={!file || pending}
        onClick={uploadReceipt}
      >
        {pending ? <LoaderCircle className="animate-spin" /> : <FileUp />}
        {pending ? "Uploading receipt…" : "Submit receipt and continue"}
      </Button>
    </div>
  );
}
