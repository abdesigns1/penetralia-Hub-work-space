"use client";
import { useState } from "react";
import { BellRing, Building2, CalendarCog, CreditCard, Save, ShieldCheck } from "lucide-react";
import { saveSettings } from "@/app/admin/(protected)/settings/actions";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import type { PlatformSettings } from "@/lib/admin-settings";
const sections = [
  ["business", "Business Profile", Building2],
  ["booking", "Booking Settings", CalendarCog],
  ["payments", "Payments", CreditCard],
  ["notifications", "Notifications", BellRing],
  ["security", "Security", ShieldCheck],
] as const;
type Section = (typeof sections)[number][0];
const input =
  "border-brand-brown/20 h-11 w-full rounded-md border bg-white px-3 text-sm outline-none focus:border-brand-yellow";
export function SettingsPage({ settings }: { settings: PlatformSettings }) {
  const [section, setSection] = useState<Section>("business");
  return (
    <main className="mx-auto w-full max-w-[1160px] px-5 py-8 sm:px-8">
      <AdminPageHeader
        title="Settings"
        description="Configure live business, booking, payment, and notification settings."
      />
      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <nav className="border-brand-brown/10 rounded-xl border bg-white p-2">
          {sections.map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm ${section === id ? "bg-brand-yellow font-semibold" : "text-brand-brown/65 hover:bg-brand-cream"}`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </nav>
        <form
          action={saveSettings}
          className="border-brand-brown/10 rounded-2xl border bg-white shadow-sm"
        >
          <input type="hidden" name="section" value={section} />
          <header className="border-brand-brown/10 border-b px-7 py-5">
            <h2 className="text-xl font-semibold">
              {sections.find(([id]) => id === section)?.[1]}
            </h2>
            <p className="text-brand-brown/50 mt-1 text-xs">Changes here are stored in Supabase.</p>
          </header>
          <div className="grid gap-5 p-7 sm:grid-cols-2">
            {section === "business" && (
              <>
                <Field label="Business Name">
                  <input
                    name="business_name"
                    required
                    className={input}
                    defaultValue={settings.business_name}
                  />
                </Field>
                <Field label="Support Email">
                  <input
                    name="support_email"
                    type="email"
                    required
                    className={input}
                    defaultValue={settings.support_email}
                  />
                </Field>
                <Field label="Phone Number">
                  <input name="phone" className={input} defaultValue={settings.phone} />
                </Field>
                <Field label="Timezone">
                  <input className={input} value={settings.timezone} readOnly />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Business Address">
                    <textarea
                      name="address"
                      className={`${input} min-h-24 py-3`}
                      defaultValue={settings.address}
                    />
                  </Field>
                </div>
              </>
            )}
            {section === "booking" && (
              <>
                <NumberField
                  name="minimum_booking_hours"
                  label="Default Minimum Booking"
                  value={settings.minimum_booking_hours}
                  unit="hours"
                />
                <NumberField
                  name="turnover_buffer_minutes"
                  label="Turnover Buffer"
                  value={settings.turnover_buffer_minutes}
                  unit="minutes"
                />
                <NumberField
                  name="booking_lead_hours"
                  label="Booking Lead Time"
                  value={settings.booking_lead_hours}
                  unit="hours"
                />
                <NumberField
                  name="maximum_advance_days"
                  label="Maximum Advance Booking"
                  value={settings.maximum_advance_days}
                  unit="days"
                />
                <div className="sm:col-span-2">
                  <Field label="Cancellation Policy">
                    <textarea
                      name="cancellation_policy"
                      className={`${input} min-h-28 py-3`}
                      defaultValue={settings.cancellation_policy}
                    />
                  </Field>
                </div>
              </>
            )}
            {section === "payments" && (
              <>
                <Field label="Payment Provider">
                  <input className={input} value="Paystack" readOnly />
                </Field>
                <Field label="Currency">
                  <input className={input} value="NGN — Nigerian Naira" readOnly />
                </Field>
                <Field label="Statement Descriptor">
                  <input
                    name="statement_descriptor"
                    className={input}
                    defaultValue={settings.statement_descriptor}
                  />
                </Field>
                <NumberField
                  name="tax_rate"
                  label="Default Tax Rate"
                  value={settings.tax_rate}
                  unit="%"
                />
              </>
            )}
            {section === "notifications" && (
              <div className="space-y-3 sm:col-span-2">
                <Toggle
                  name="notify_new_booking"
                  label="New booking received"
                  checked={settings.preferences.notify_new_booking}
                />
                <Toggle
                  name="notify_payment_verified"
                  label="Payment verified"
                  checked={settings.preferences.notify_payment_verified}
                />
                <Toggle
                  name="notify_booking_approved"
                  label="Booking approved"
                  checked={settings.preferences.notify_booking_approved}
                />
                <Toggle
                  name="notify_booking_cancelled"
                  label="Booking cancelled"
                  checked={settings.preferences.notify_booking_cancelled}
                />
                <Toggle
                  name="daily_summary"
                  label="Daily schedule summary"
                  checked={settings.preferences.daily_summary}
                />
              </div>
            )}
            {section === "security" && (
              <div className="rounded-lg border p-4 sm:col-span-2">
                <p className="font-semibold">Administrator security is managed by Supabase Auth.</p>
                <p className="text-brand-brown/50 mt-2 text-sm">
                  Passwords and sessions are never stored in site settings.
                </p>
              </div>
            )}
          </div>
          {section !== "security" && (
            <footer className="border-brand-brown/10 flex justify-end border-t px-7 py-4">
              <Button className="bg-brand-yellow text-brand-black hover:bg-[#dfb20e]" type="submit">
                <Save />
                Save Changes
              </Button>
            </footer>
          )}
        </form>
      </div>
    </main>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="admin-label mb-2 block">{label}</span>
      {children}
    </label>
  );
}
function NumberField({
  name,
  label,
  value,
  unit,
}: {
  name: string;
  label: string;
  value: number;
  unit: string;
}) {
  return (
    <Field label={label}>
      <div className="flex">
        <input
          name={name}
          type="number"
          min="0"
          required
          className={`${input} rounded-r-none`}
          defaultValue={value}
        />
        <span className="border-brand-brown/20 bg-brand-cream flex items-center rounded-r-md border px-4 text-xs">
          {unit}
        </span>
      </div>
    </Field>
  );
}
function Toggle({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="flex justify-between rounded-lg border p-4 text-sm font-semibold">
      <span>{label}</span>
      <input
        name={name}
        type="checkbox"
        defaultChecked={checked}
        className="accent-brand-yellow size-4"
      />
    </label>
  );
}
