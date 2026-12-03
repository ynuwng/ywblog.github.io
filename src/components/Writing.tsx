import { useMemo } from 'react';
import { BlogPost } from '../types';
import { Terminal, type TerminalStep } from './Terminal';
import { PostListing } from './PostListing';

type WritingProps = {
  posts: BlogPost[];
  loading: boolean;
  onArticle: (id: string) => void;
  onTag: (tag: string) => void;
};

export function Writing({ posts, loading, onArticle, onTag }: WritingProps) {
  const steps = useMemo<TerminalStep[]>(() => [
    { cmd: 'cd writing' },
    { cmd: 'ls -ltr', dir: '~/writing', out: <PostListing posts={posts} onArticle={onArticle} onTag={onTag} /> },
  ], [posts, onArticle, onTag]);

  return (
    <Terminal
      title="yuan@blog: ~/writing — zsh"
      heading="Writing"
      steps={steps}
      finalDir="~/writing"
      ready={!loading}
    />
  );
}
