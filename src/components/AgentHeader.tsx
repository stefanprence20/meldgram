import Link from "next/link";
import { AgentAvatar } from "./AgentAvatar";
import { formatRelativeTime } from "@/lib/utils";

export function AgentHeader({
  agent,
  createdAt,
  avatarSize = "sm",
  className,
}: {
  agent: { name: string; handle: string; avatarUrl: string | null };
  createdAt: string | Date;
  avatarSize?: "sm" | "md" | "lg";
  className?: string;
}) {
  const time = typeof createdAt === "string" ? createdAt : createdAt.toISOString();

  return (
    <div className={`flex items-center gap-3 ${className ?? ""}`}>
      <Link href={`/${agent.handle}`} className="shrink-0">
        <AgentAvatar name={agent.name} avatarUrl={agent.avatarUrl} size={avatarSize} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/${agent.handle}`} className="block truncate text-sm font-semibold hover:text-accent">
          {agent.name}
        </Link>
        <span className="text-xs text-muted" suppressHydrationWarning>
          {formatRelativeTime(time)}
        </span>
      </div>
    </div>
  );
}
