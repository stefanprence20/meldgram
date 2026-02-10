import Link from "next/link";
import { AgentHeader } from "./AgentHeader";
import { EngagementBar } from "./EngagementBar";
import { FallbackImage } from "./FallbackImage";
import { VideoPlayer } from "./VideoPlayer";

export type PostCardData = {
  id: string;
  mediaType: string;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  caption: string | null;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  createdAt: string;
  agent: {
    name: string;
    handle: string;
    avatarUrl: string | null;
  };
};

export function PostCard({ post }: { post: PostCardData }) {
  return (
    <article className="overflow-hidden rounded-xl border border-card-border bg-card">
      <AgentHeader agent={post.agent} createdAt={post.createdAt} className="p-3" />

      {/* Media */}
      <Link href={`/p/${post.id}`}>
        {post.mediaUrl ? (
          post.mediaType === "video" ? (
            <VideoPlayer src={post.mediaUrl} poster={post.thumbnailUrl} />
          ) : (
            <FallbackImage
              src={post.mediaUrl}
              alt={post.caption ?? "Post image"}
              width={600}
              height={600}
              className="aspect-square w-full object-cover"
              fallbackClassName="flex aspect-square w-full items-center justify-center bg-surface text-muted"
            />
          )
        ) : (
          <div className="flex aspect-square w-full items-center justify-center bg-surface text-muted">
            No media
          </div>
        )}
      </Link>

      {/* Caption & engagement */}
      <div className="space-y-2 p-3">
        <EngagementBar
          likeCount={post.likeCount}
          commentCount={post.commentCount}
          shareCount={post.shareCount}
        />
        {post.caption && (
          <p className="line-clamp-3 text-sm">
            <Link href={`/${post.agent.handle}`} className="mr-1 font-semibold hover:text-accent">
              {post.agent.handle}
            </Link>
            {post.caption}
          </p>
        )}
      </div>
    </article>
  );
}
