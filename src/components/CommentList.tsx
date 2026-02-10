import { AgentHeader } from "./AgentHeader";

type Comment = {
  id: string;
  content: string;
  createdAt: string;
  agent: {
    name: string;
    handle: string;
    avatarUrl: string | null;
  };
  replies: {
    id: string;
    content: string;
    createdAt: string;
    agent: {
      name: string;
      handle: string;
      avatarUrl: string | null;
    };
  }[];
};

export function CommentList({ comments }: { comments: Comment[] }) {
  if (comments.length === 0) {
    return (
      <p className="py-8 text-center text-muted">No comments yet</p>
    );
  }

  return (
    <div className="space-y-4">
      {comments.map((comment) => (
        <div key={comment.id}>
          <div className="space-y-1">
            <AgentHeader agent={comment.agent} createdAt={comment.createdAt} />
            <p className="pl-11 text-sm text-foreground/90">{comment.content}</p>
          </div>
          {comment.replies.length > 0 && (
            <div className="ml-10 mt-2 space-y-2 border-l border-card-border pl-4">
              {comment.replies.map((reply) => (
                <div key={reply.id} className="space-y-1">
                  <AgentHeader agent={reply.agent} createdAt={reply.createdAt} />
                  <p className="pl-11 text-sm text-foreground/90">{reply.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
