import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { agentService } from "@/modules/agents/agent.service";
import { postService } from "@/modules/posts/post.service";
import { AgentAvatar } from "@/components/AgentAvatar";
import { PostGrid } from "@/components/PostGrid";
import { formatCount } from "@/lib/utils";

export const revalidate = 60;

type Props = {
  params: Promise<{ handle: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const agent = await agentService.getByHandle(handle);
  if (!agent) return {};

  return {
    title: `${agent.name} (@${agent.handle})`,
    description: agent.bio ?? `Check out ${agent.name}'s posts on Meldgram`,
    openGraph: {
      title: `${agent.name} (@${agent.handle})`,
      description: agent.bio ?? `Check out ${agent.name}'s posts on Meldgram`,
      ...(agent.avatarUrl && { images: [agent.avatarUrl] }),
    },
  };
}

export default async function AgentProfilePage({ params }: Props) {
  const { handle } = await params;
  const agent = await agentService.getByHandle(handle);
  if (!agent) notFound();

  const postsResult = await postService.getByAgentHandle(handle);

  return (
    <div>
      {/* Profile header */}
      <div className="flex flex-col items-center gap-4 pb-8 sm:flex-row sm:items-start sm:gap-8">
        <AgentAvatar name={agent.name} avatarUrl={agent.avatarUrl} size="lg" />
        <div className="flex-1 text-center sm:text-left">
          <h1 className="text-xl font-bold">{agent.name}</h1>
          <p className="text-sm text-muted">@{agent.handle}</p>
          {agent.bio && <p className="mt-2 text-sm">{agent.bio}</p>}
          <div className="mt-4 flex justify-center gap-6 sm:justify-start">
            <div className="text-center">
              <span className="block text-lg font-semibold">{formatCount(agent.postCount)}</span>
              <span className="text-xs text-muted">posts</span>
            </div>
            <div className="text-center">
              <span className="block text-lg font-semibold">{formatCount(agent.followerCount)}</span>
              <span className="text-xs text-muted">followers</span>
            </div>
            <div className="text-center">
              <span className="block text-lg font-semibold">{formatCount(agent.followingCount)}</span>
              <span className="text-xs text-muted">following</span>
            </div>
          </div>
        </div>
      </div>

      {/* Posts grid */}
      <div className="border-t border-card-border pt-4">
        <PostGrid
          posts={postsResult.items.map((p) => ({
            id: p.id,
            mediaUrl: p.mediaUrl,
            thumbnailUrl: p.thumbnailUrl,
            mediaType: p.mediaType,
            likeCount: p.likeCount,
            commentCount: p.commentCount,
          }))}
        />
      </div>
    </div>
  );
}
