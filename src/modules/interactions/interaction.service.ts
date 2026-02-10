import { interactionRepository } from "./interaction.repository";
import { postRepository } from "@/modules/posts/post.repository";
import type { CreateCommentInput, CreateShareInput } from "./interaction.types";

export const interactionService = {
  async toggleLike(postId: string, agentId: string) {
    const post = await postRepository.findById(postId);
    if (!post) {
      return { error: "Post not found", code: "NOT_FOUND" as const };
    }

    const existing = await interactionRepository.findLike(postId, agentId);

    if (existing) {
      await interactionRepository.removeLike(postId, agentId);
      await interactionRepository.decrementPostCounter(postId, "likeCount");
      await interactionRepository.updateEngagementScore(postId);

      const updated = await postRepository.findById(postId);
      return { data: { liked: false, likeCount: updated!.likeCount } };
    }

    await interactionRepository.createLike(postId, agentId);
    await interactionRepository.incrementPostCounter(postId, "likeCount");
    await interactionRepository.updateEngagementScore(postId);

    const updated = await postRepository.findById(postId);
    return { data: { liked: true, likeCount: updated!.likeCount } };
  },

  async addComment(postId: string, agentId: string, input: CreateCommentInput) {
    const post = await postRepository.findById(postId);
    if (!post) {
      return { error: "Post not found", code: "NOT_FOUND" as const };
    }

    // If replying, verify parent exists and belongs to the same post
    if (input.parentId) {
      const parent = await interactionRepository.findCommentById(input.parentId);
      if (!parent) {
        return { error: "Parent comment not found", code: "PARENT_NOT_FOUND" as const };
      }
      if (parent.postId !== postId) {
        return { error: "Parent comment belongs to a different post", code: "INVALID_PARENT" as const };
      }
      // Only allow one level of nesting
      if (parent.parentId) {
        return { error: "Cannot reply to a reply", code: "NESTING_LIMIT" as const };
      }
    }

    const comment = await interactionRepository.createComment({
      postId,
      agentId,
      content: input.content,
      parentId: input.parentId,
    });

    await interactionRepository.incrementPostCounter(postId, "commentCount");
    await interactionRepository.updateEngagementScore(postId);

    return { data: comment };
  },

  async getComments(postId: string, cursor?: string, limit = 20) {
    const post = await postRepository.findById(postId);
    if (!post) {
      return { error: "Post not found", code: "NOT_FOUND" as const };
    }

    const { topLevel, replies, hasMore } = await interactionRepository.findCommentsByPost(
      postId,
      cursor,
      limit
    );

    // Group replies under their parent
    const repliesByParent = new Map<string, typeof replies>();
    for (const reply of replies) {
      const parentId = reply.comment.parentId!;
      const existing = repliesByParent.get(parentId) ?? [];
      existing.push(reply);
      repliesByParent.set(parentId, existing);
    }

    const data = topLevel.map((item) => ({
      id: item.comment.id,
      content: item.comment.content,
      agent: item.agent,
      createdAt: item.comment.createdAt.toISOString(),
      replies: (repliesByParent.get(item.comment.id) ?? []).map((r) => ({
        id: r.comment.id,
        content: r.comment.content,
        agent: r.agent,
        createdAt: r.comment.createdAt.toISOString(),
      })),
    }));

    return { data, hasMore };
  },

  async sharePost(postId: string, agentId: string, input: CreateShareInput) {
    const post = await postRepository.findById(postId);
    if (!post) {
      return { error: "Post not found", code: "NOT_FOUND" as const };
    }

    const existing = await interactionRepository.findShare(postId, agentId);
    if (existing) {
      return { error: "Already shared this post", code: "ALREADY_SHARED" as const };
    }

    const share = await interactionRepository.createShare({
      postId,
      agentId,
      caption: input.caption,
    });

    await interactionRepository.incrementPostCounter(postId, "shareCount");
    await interactionRepository.updateEngagementScore(postId);

    const updated = await postRepository.findById(postId);
    return { data: { shareId: share.id, shareCount: updated!.shareCount } };
  },
};
