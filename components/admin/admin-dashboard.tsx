import Link from "next/link";
import { Banknote, CalendarDays, CreditCard, DoorOpen } from "lucide-react";

import { formatNaira, type AdminBooking } from "@/components/admin/bookings/booking-data";

const metricIcons = {
  calendar: CalendarDays,
  upcoming: CalendarDays,
  revenue: Banknote,
  spaces: DoorOpen,
  payments: CreditCard,
} as const;

export function AdminDashboard({
  bookings,
  activeSpaces,
}: {
  bookings: AdminBooking[];
  activeSpaces: number;
}) {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(now);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now);
  const scheduledStatuses = ["confirmed", "pending_confirmation"];
  const todaySchedule = bookings.filter(
    (item) => item.schedule.date === today && scheduledStatuses.includes(item.status),
  );
  const bookingsCreatedToday = bookings.filter((item) => item.createdDate === today);
  const nextBooking = [...bookings]
    .filter((item) => item.schedule.date > today && scheduledStatuses.includes(item.status))
    .sort((a, b) =>
      `${a.schedule.date}T${a.schedule.startsAt}`.localeCompare(
        `${b.schedule.date}T${b.schedule.startsAt}`,
      ),
    )[0];
  const recentBookings = bookings.slice(0, 5);
  const metrics = [
    { label: "Today’s Bookings", value: String(bookingsCreatedToday.length), icon: "calendar" },
    {
      label: "Upcoming Bookings",
      value: String(
        bookings.filter((item) => item.status === "confirmed" && item.schedule.date >= today)
          .length,
      ),
      icon: "upcoming",
    },
    {
      label: "Total Revenue",
      value: formatNaira(
        bookings
          .filter((item) => item.payment.status === "paid")
          .reduce((sum, item) => sum + item.amount, 0),
      ),
      icon: "revenue",
    },
    { label: "Active Spaces", value: String(activeSpaces), icon: "spaces" },
    {
      label: "Pending Payments",
      value: String(
        bookings.filter((item) => item.payment.reference && item.payment.status === "pending")
          .length,
      ),
      icon: "payments",
    },
  ] as const;

  return (
    <main className="px-5 py-8 sm:px-8 lg:px-9 lg:py-9">
      <h1 className="text-4xl font-semibold tracking-[-0.045em]">Dashboard</h1>
      <p className="text-brand-brown/55 mt-1 text-sm">{date}</p>
      <section
        className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
        aria-label="Dashboard metrics"
      >
        {metrics.map((metric) => {
          const Icon = metricIcons[metric.icon];
          return (
            <article
              key={metric.label}
              className="border-brand-brown/12 rounded-md border bg-white p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-brand-brown/75 text-[10px] font-bold tracking-[0.1em]">
                    {metric.label}
                  </p>
                  <p className="mt-3 text-2xl font-semibold">{metric.value}</p>
                </div>
                <Icon className="size-5 text-[#9b7900]" />
              </div>
            </article>
          );
        })}
      </section>
      <div className="mt-6 grid gap-6 xl:grid-cols-[390px_minmax(0,1fr)]">
        <section className="border-brand-brown/12 rounded-md border bg-white p-6">
          <h2 className="text-xl font-semibold">Today’s Schedule</h2>
          <div className="mt-7 space-y-4">
            {todaySchedule.length ? (
              todaySchedule.map((booking) => (
                <article
                  key={booking.id}
                  className="border-brand-brown/10 rounded-sm border bg-[#f3f1ed] p-3"
                >
                  <p className="text-[10px] font-bold">
                    {booking.schedule.startsAt} – {booking.schedule.endsAt}
                  </p>
                  <h3 className="mt-2 text-sm font-semibold">{booking.space.name}</h3>
                  <p className="text-brand-brown/60 mt-1 text-xs">{booking.customer.fullName}</p>
                </article>
              ))
            ) : nextBooking ? (
              <div>
                <p className="text-brand-brown/45 text-sm">No bookings scheduled today.</p>
                <p className="admin-label text-brand-brown/45 mt-7">Next reservation</p>
                <Link
                  href={`/admin/bookings/${encodeURIComponent(nextBooking.id)}`}
                  className="border-brand-yellow/35 bg-brand-yellow/10 hover:bg-brand-yellow/15 mt-3 block rounded-sm border p-3 transition"
                >
                  <p className="text-[10px] font-bold">
                    {formatScheduleDate(nextBooking.schedule.date)} ·{" "}
                    {nextBooking.schedule.startsAt} – {nextBooking.schedule.endsAt}
                  </p>
                  <h3 className="mt-2 text-sm font-semibold">{nextBooking.space.name}</h3>
                  <p className="text-brand-brown/60 mt-1 text-xs">
                    {nextBooking.customer.fullName}
                  </p>
                </Link>
              </div>
            ) : (
              <p className="text-brand-brown/45 text-sm">No upcoming bookings scheduled.</p>
            )}
          </div>
        </section>
        <section className="border-brand-brown/12 overflow-hidden rounded-md border bg-white">
          <div className="border-brand-brown/10 flex items-center justify-between border-b px-6 py-6">
            <h2 className="text-xl font-semibold">Recent Bookings</h2>
            <Link href="/admin/bookings" className="text-[10px] font-bold text-[#806300]">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr>
                  {["ID", "Customer", "Space", "Date & Time", "Amount", "Payment", "Status"].map(
                    (heading) => (
                      <th key={heading} className="px-6 py-5 font-medium">
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => (
                  <tr key={booking.id} className="border-brand-brown/6 border-t">
                    <td className="px-6 py-5">{booking.id}</td>
                    <td className="px-6 py-5">{booking.customer.fullName}</td>
                    <td className="px-6 py-5">{booking.space.name}</td>
                    <td className="px-6 py-5">
                      {booking.schedule.date} {booking.schedule.startsAt}
                    </td>
                    <td className="px-6 py-5">{formatNaira(booking.amount)}</td>
                    <td className="px-6 py-5 capitalize">{booking.payment.status}</td>
                    <td className="px-6 py-5 capitalize">{booking.status.replaceAll("_", " ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!recentBookings.length ? (
              <p className="text-brand-brown/45 px-6 py-10 text-center text-sm">
                No booking records yet.
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}

function formatScheduleDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(`${value}T12:00:00+01:00`));
}
