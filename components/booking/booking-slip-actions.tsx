"use client";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
export function BookingSlipActions({ reference }: { reference: string }) {
  function download(elementId: "booking-ticket" | "booking-invoice", documentName: string) {
    const documentElement = document.getElementById(elementId);
    if (!documentElement) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${documentName} ${reference}</title><style>body{font-family:Arial,sans-serif;padding:40px;color:#211a15}main{max-width:720px;margin:auto;border:1px solid #ddd;padding:32px}dl{display:grid;grid-template-columns:1fr 1fr;gap:18px}dt{font-size:11px;text-transform:uppercase;color:#766}dd{margin:5px 0 0;font-weight:600}h1,h2{margin-top:0}</style></head><body><main>${documentElement.innerHTML}</main></body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `penetralia-${documentName.toLowerCase()}-${reference}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="mt-8 flex flex-wrap justify-center gap-3 print:hidden">
      <Button type="button" variant="outline" onClick={() => window.print()}>
        <Printer />
        Print / Save PDF
      </Button>
      <Button
        type="button"
        className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
        onClick={() => download("booking-ticket", "Ticket")}
      >
        <Download />
        Download ticket
      </Button>
      <Button
        type="button"
        className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
        onClick={() => download("booking-invoice", "Invoice")}
      >
        <Download />
        Download invoice
      </Button>
    </div>
  );
}
