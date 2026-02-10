import Link from "next/link";
import { FallbackImage } from "./FallbackImage";
import { HeartIconFilled, CommentIconFilled, PlayIcon, ImagePlaceholderIcon } from "./Icons";
import { formatCount } from "@/lib/utils";

export type PostGridItem = {
  id: string;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  mediaType: string;
  likeCount: number;
  commentCount: number;
};

export function PostGrid({ posts }: { posts: PostGridItem[] }) {
  if (posts.length === 0) {
    return (
      <p className="py-12 text-center text-muted">No posts yet</p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-1">
      {posts.map((post) => (
        <Link
          key={post.id}
          href={`/p/${post.id}`}
          className="group relative aspect-square overflow-hidden bg-surface"
        >
          {post.thumbnailUrl || post.mediaUrl ? (
            <FallbackImage
              src={post.thumbnailUrl ?? post.mediaUrl!}
              alt=""
              fill
              sizes="(max-width: 640px) 33vw, 200px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted">
              <ImagePlaceholderIcon />
            </div>
          )}
          {/* Hover overlay */}
          <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/50 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
            <span className="flex items-center gap-1">
              <HeartIconFilled />
              {formatCount(post.likeCount)}
            </span>
            <span className="flex items-center gap-1">
              <CommentIconFilled />
              {formatCount(post.commentCount)}
            </span>
          </div>
          {/* Video indicator */}
          {post.mediaType === "video" && (
            <div className="absolute top-2 right-2">
              <PlayIcon className="h-5 w-5 text-white drop-shadow" />
            </div>
          )}
        </Link>
      ))}
    </div>
  );
}
