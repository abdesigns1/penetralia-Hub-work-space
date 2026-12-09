"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Banknote, LoaderCircle } from "lucide-react";

import { markManualPaymentPaid } from "@/app/admin/(protected)/bookings/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface MarkManualPaymentPaidButtonProps {
  bookingReference: string;
  customerName: string;
  amountLabel: string;
  paymentLabel: string;
}

export function MarkManualPaymentPaidButton({
  bookingReference,
  customerName,
  amountLabel,
  paymentLabel,
}: MarkManualPaymentPaidButtonProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function markAsPaid() {
    setMessage(null);
    startTransition(async () => {
      const result = await markManualPaymentPaid(bookingReference);

      if (!result.ok) {
        setMessage(result.message);
        return;
      }

      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (pending) return;
        setOpen(nextOpen);
        if (!nextOpen) setMessage(null);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" className="bg-brand-yellow text-brand-black text-xs hover:bg-[#dfb20e]">
          <Banknote /> Mark as Paid
        </Button>
      </DialogTrigger>

      <DialogContent
        className="border-brand-brown/10 overflow-hidden rounded-2xl bg-white p-0 sm:max-w-md"
        showCloseButton={!pending}
        onEscapeKeyDown={(event) => pending && event.preventDefault()}
        onPointerDownOutside={(event) => pending && event.preventDefault()}
      >
        <div className="p-6 sm:p-7">
          <DialogHeader>
            <div className="bg-brand-yellow/20 mb-3 grid size-12 place-items-center rounded-full text-[#806300]">
              <Banknote className="size-6" aria-hidden="true" />
            </div>
            <DialogTitle className="text-2xl tracking-[-0.03em]">Confirm payment?</DialogTitle>
            <DialogDescription className="text-brand-brown/60 pt-1 leading-6">
              Confirm that <strong className="text-brand-black">{customerName}</strong> has paid{" "}
              <strong className="text-brand-black">{amountLabel}</strong> by {paymentLabel} for
              booking {bookingReference}.
            </DialogDescription>
          </DialogHeader>

          <div className="bg-brand-cream mt-5 rounded-xl p-4 text-xs leading-5">
            Verify the payment in the company account or inspect the customer’s proof of payment
            before continuing. This will mark the transaction as paid and confirm the booking.
          </div>

          {message ? (
            <p
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {message}
            </p>
          ) : null}
        </div>

        <DialogFooter className="border-brand-brown/10 bg-brand-cream/60 border-t px-6 py-4 sm:px-7">
          <DialogClose asChild>
            <Button variant="outline" disabled={pending} className="bg-white">
              Cancel
            </Button>
          </DialogClose>
          <Button
            disabled={pending}
            onClick={markAsPaid}
            className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]"
          >
            {pending ? (
              <>
                <LoaderCircle className="animate-spin" /> Recording…
              </>
            ) : (
              <>
                <Banknote /> Confirm Payment
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
