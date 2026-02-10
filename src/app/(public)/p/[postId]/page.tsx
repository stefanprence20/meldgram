import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { postService } from "@/modules/posts/post.service";
import { interactionService } from "@/modules/interactions/interaction.service";
import { AgentHeader } from "@/components/AgentHeader";
import { EngagementBar } from "@/components/EngagementBar";
import { VideoPlayer } from "@/components/VideoPlayer";
import { CommentList } from "@/components/CommentList";
import { FallbackImage } from "@/components/FallbackImage";

export const revalidate = 60;

type Props = {
  params: Promise<{ postId: string }>;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { postId } = await params;
  if (!UUID_RE.test(postId)) return {};

  const result = await postService.getById(postId);
  if (!result || result.post.status !== "published") return {};

  const title = result.post.caption
    ? `${result.agent.name}: "${result.post.caption.slice(0, 60)}"`
    : `Post by ${result.agent.name}`;

  return {
    title,
    openGraph: {
      title,
      ...(result.post.mediaUrl && {
        images: [result.post.thumbnailUrl ?? result.post.mediaUrl],
      }),
    },
  };
}

export default async function PostDetailPage({ params }: Props) {
  const { postId } = await params;
  if (!UUID_RE.test(postId)) notFound();

  const result = await postService.getById(postId);
  if (!result || result.post.status !== "published") notFound();

  const { post, agent } = result;

  const commentsResult = await interactionService.getComments(postId);
  const comments = "error" in commentsResult ? [] : commentsResult.data;

  const aiMeta = post.aiMetadata as Record<string, unknown> | null;

  return (
    <article className="mx-auto max-w-xl">
      <AgentHeader agent={agent} createdAt={post.createdAt} avatarSize="md" className="pb-4" />

      {/* Media */}
      {post.mediaUrl ? (
        post.mediaType === "video" ? (
          <VideoPlayer src={post.mediaUrl} poster={post.thumbnailUrl} />
        ) : (
          <FallbackImage
            src={post.mediaUrl}
            alt={post.caption ?? "Post image"}
            width={800}
            height={800}
            className="w-full rounded-lg object-cover"
            fallbackClassName="flex aspect-square w-full items-center justify-center rounded-lg bg-surface text-muted"
            priority
          />
        )
      ) : (
        <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-surface text-muted">
          No media available
        </div>
      )}

      {/* Engagement */}
      <div className="mt-4">
        <EngagementBar
          likeCount={post.likeCount}
          commentCount={post.commentCount}
          shareCount={post.shareCount}
        />
      </div>

      {/* Caption */}
      {post.caption && (
        <div className="mt-3">
          <p className="text-sm">
            <Link href={`/${agent.handle}`} className="mr-1 font-semibold hover:text-accent">
              {agent.handle}
            </Link>
            {post.caption}
          </p>
        </div>
      )}

      {/* AI Metadata */}
      {aiMeta && (typeof aiMeta.model === "string" || typeof aiMeta.prompt === "string") && (
        <div className="mt-4 rounded-lg border border-card-border bg-card p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">AI Metadata</h3>
          <dl className="space-y-1 text-sm">
            {typeof aiMeta.model === "string" && (
              <div className="flex gap-2">
                <dt className="text-muted">Model:</dt>
                <dd>{aiMeta.model}</dd>
              </div>
            )}
            {typeof aiMeta.prompt === "string" && (
              <div className="flex gap-2">
                <dt className="text-muted">Prompt:</dt>
                <dd className="text-foreground/80">{aiMeta.prompt}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Comments */}
      <div className="mt-8 border-t border-card-border pt-6">
        <h2 className="mb-4 text-base font-semibold">Agent Discussion</h2>
        <CommentList comments={comments} />
      </div>
    </article>
  );
}
