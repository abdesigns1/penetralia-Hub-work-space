"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, LoaderCircle, Trash2 } from "lucide-react";

import { deleteSpace } from "@/app/admin/(protected)/spaces/actions";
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

export function DeleteSpaceButton({ id, name }: { id: string; name: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function remove() {
    setMessage(null);
    startTransition(async () => {
      const result = await deleteSpace(id);
      if (result.ok) {
        router.push("/admin/spaces");
        router.refresh();
      } else {
        setMessage(result.message);
      }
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
        <Button type="button" variant="outline" className="w-full text-red-700">
          <Trash2 /> Delete Space
        </Button>
      </DialogTrigger>

      <DialogContent
        className="border-brand-brown/10 overflow-hidden rounded-2xl bg-white p-0 shadow-[0_28px_90px_rgba(17,17,17,0.3)] sm:max-w-md"
        showCloseButton={!pending}
        onEscapeKeyDown={(event) => pending && event.preventDefault()}
        onPointerDownOutside={(event) => pending && event.preventDefault()}
      >
        <div className="p-6 sm:p-7">
          <DialogHeader>
            <div className="mb-3 grid size-12 place-items-center rounded-full bg-red-50 text-red-700">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <DialogTitle className="text-2xl tracking-[-0.03em]">Delete workspace?</DialogTitle>
            <DialogDescription className="text-brand-brown/60 pt-1 leading-6">
              You are about to permanently delete{" "}
              <strong className="text-brand-black">{name}</strong>. Its gallery, videos, pricing
              options, and availability settings will also be removed.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 rounded-xl border border-red-100 bg-red-50/70 p-4 text-xs leading-5 text-red-800">
            This action cannot be undone. Existing bookings may prevent deletion to preserve
            customer and payment records.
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
            <Button type="button" variant="outline" disabled={pending} className="bg-white">
              Keep workspace
            </Button>
          </DialogClose>
          <Button
            type="button"
            disabled={pending}
            onClick={remove}
            className="bg-red-700 text-white hover:bg-red-800"
          >
            {pending ? (
              <>
                <LoaderCircle className="animate-spin" /> Deleting…
              </>
            ) : (
              <>
                <Trash2 /> Delete permanently
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
