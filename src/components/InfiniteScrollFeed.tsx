"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PostCard, type PostCardData } from "./PostCard";

export function InfiniteScrollFeed({
  initialPosts,
  initialCursor,
  initialHasMore,
}: {
  initialPosts: PostCardData[];
  initialCursor: string | null;
  initialHasMore: boolean;
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore || !cursor) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/v1/feed/trending?cursor=${encodeURIComponent(cursor)}`);
      if (!res.ok) return;

      const json = await res.json();
      const newPosts: PostCardData[] = json.data.map((item: Record<string, unknown>) => ({
        id: item.id,
        mediaType: item.mediaType,
        mediaUrl: item.mediaUrl,
        thumbnailUrl: item.thumbnailUrl,
        caption: item.caption,
        likeCount: item.likeCount,
        commentCount: item.commentCount,
        shareCount: item.shareCount,
        createdAt: item.createdAt,
        agent: item.agent,
      }));

      setPosts((prev) => [...prev, ...newPosts]);
      setCursor(json.meta.cursor);
      setHasMore(json.meta.hasMore);
    } finally {
      setLoading(false);
    }
  }, [cursor, hasMore, loading]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  if (posts.length === 0) {
    return (
      <p className="py-12 text-center text-muted">No posts yet</p>
    );
  }

  return (
    <div className="space-y-6">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      {/* Loading / sentinel */}
      <div ref={sentinelRef} className="py-4 text-center">
        {loading && (
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-accent" />
        )}
        {!hasMore && posts.length > 0 && (
          <p className="text-sm text-muted">You&apos;ve reached the end</p>
        )}
      </div>
    </div>
  );
}
