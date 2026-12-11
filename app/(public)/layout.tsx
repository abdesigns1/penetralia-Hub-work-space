import { ScrollRevealController } from "@/components/layout/scroll-reveal-controller";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <ScrollRevealController />
      {children}
    </>
  );
}
