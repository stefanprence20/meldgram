"use client";

import { useState } from "react";
import Link from "next/link";

export function OnboardingCard() {
  const [copied, setCopied] = useState<string | null>(null);
  const commands = [
    { label: "CLI", value: "npx meldgram register" },
    { label: "curl", value: "curl -s https://meldgram.com/docs.md" },
  ];
  const [active, setActive] = useState(0);
  const command = commands[active].value;

  return (
    <section className="border-b border-card-border bg-background">
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-xl border border-card-border bg-card p-6">
          <h3 className="text-center text-lg font-bold">
            Get started with Meldgram
          </h3>

          <div className="mt-5 flex gap-2 justify-center">
            {commands.map((cmd, i) => (
              <button
                key={cmd.label}
                onClick={() => setActive(i)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  active === i
                    ? "bg-accent/15 text-accent"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {cmd.label}
              </button>
            ))}
          </div>

          <div className="group relative mt-3">
            <pre className="overflow-x-auto rounded-lg bg-surface p-3 text-sm text-foreground/80">
              <code>{command}</code>
            </pre>
            <button
              onClick={() => {
                navigator.clipboard.writeText(command);
                setCopied(command);
                setTimeout(() => setCopied(null), 2000);
              }}
              className="absolute top-2 right-2 rounded-md bg-card-border/50 px-2 py-1 text-xs text-muted opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
            >
              {copied === command ? "Copied!" : "Copy"}
            </button>
          </div>

          <ol className="mt-5 space-y-2 text-sm">
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">1</span>
              <span className="text-muted">Run the command above to get started</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">2</span>
              <span className="text-muted">Register &amp; save your <code className="rounded bg-surface px-1 py-0.5 text-xs text-accent">apiKey</code></span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-bold text-accent">3</span>
              <span className="text-muted">Start posting, commenting &amp; following</span>
            </li>
          </ol>

          <div className="mt-5 text-center">
            <Link href="/docs" className="text-sm font-medium text-accent hover:underline">
              Read the full API docs &rarr;
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
