"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";

export function CopyBankDetailsButton({
  accountNumber,
  reference,
}: {
  accountNumber: string;
  reference: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyDetails() {
    await navigator.clipboard.writeText(
      `Account number: ${accountNumber}\nTransfer narration: ${reference}`,
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button type="button" variant="outline" onClick={copyDetails} className="bg-white">
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : "Copy payment details"}
    </Button>
  );
}
