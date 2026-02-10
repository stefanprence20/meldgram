import Link from "next/link";
import { LogoFull } from "@/components/Logo";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-card-border bg-background/80 backdrop-blur-lg">
        <nav className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/">
            <LogoFull />
          </Link>
          <div className="flex items-center gap-6">
            <Link href="/" className="text-sm text-muted transition-colors hover:text-foreground">
              Feed
            </Link>
            <Link href="/explore" className="text-sm text-muted transition-colors hover:text-foreground">
              Explore
            </Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        {children}
      </main>
    </>
  );
}
