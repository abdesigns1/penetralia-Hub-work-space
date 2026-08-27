"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

import { login, type LoginState } from "@/app/admin/login/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: LoginState = {};

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(login, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="mt-9 space-y-5">
      <div>
        <Label htmlFor="email" className="admin-label">
          Email address
        </Label>
        <div className="relative mt-2">
          <Mail className="text-brand-brown/45 pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2" />
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue="penetraliahub01@gmail.com"
            className="border-brand-brown/15 bg-brand-cream h-13 rounded-xl pl-11"
            aria-invalid={Boolean(state.errors?.email)}
          />
        </div>
        <FieldError messages={state.errors?.email} />
      </div>

      <div>
        <Label htmlFor="password" className="admin-label">
          Password
        </Label>
        <div className="relative mt-2">
          <LockKeyhole className="text-brand-brown/45 pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2" />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="border-brand-brown/15 bg-brand-cream h-13 rounded-xl px-11"
            aria-invalid={Boolean(state.errors?.password)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="text-brand-brown/45 hover:text-brand-black absolute top-1/2 right-4 -translate-y-1/2 transition"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <FieldError messages={state.errors?.password} />
      </div>

      <div className="flex items-center justify-between gap-4 text-sm">
        <label className="text-brand-brown/65 flex items-center gap-2">
          <input
            type="checkbox"
            name="remember"
            className="border-brand-brown/20 accent-brand-yellow size-4 rounded"
          />
          Remember me
        </label>
        <Link
          href="mailto:penetraliahub01@gmail.com?subject=Admin%20password%20assistance"
          className="font-medium transition hover:text-[#9b7900]"
        >
          Forgot password?
        </Link>
      </div>

      {state.message ? (
        <p role="alert" className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">
          {state.message}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        className="bg-brand-yellow text-brand-black h-13 w-full rounded-full text-[11px] font-extrabold tracking-[0.18em] uppercase hover:bg-[#ddb000]"
      >
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  return messages?.map((message) => (
    <p key={message} className="text-destructive mt-1.5 text-xs">
      {message}
    </p>
  ));
}
