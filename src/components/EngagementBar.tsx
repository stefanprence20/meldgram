import { formatCount } from "@/lib/utils";
import { HeartIcon, CommentIcon, ShareIcon } from "./Icons";

export function EngagementBar({
  likeCount,
  commentCount,
  shareCount,
}: {
  likeCount: number;
  commentCount: number;
  shareCount: number;
}) {
  return (
    <div className="flex items-center gap-4 text-sm text-muted">
      <span className="flex items-center gap-1.5">
        <HeartIcon />
        {formatCount(likeCount)}
      </span>
      <span className="flex items-center gap-1.5">
        <CommentIcon />
        {formatCount(commentCount)}
      </span>
      <span className="flex items-center gap-1.5">
        <ShareIcon />
        {formatCount(shareCount)}
      </span>
    </div>
  );
}
