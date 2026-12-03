import { useMemo } from 'react';
import { BlogPost } from '../types';
import { Terminal, type TerminalStep } from './Terminal';
import { PostListing } from './PostListing';

interface TaggedArticlesProps {
  tag: string;
  posts: BlogPost[];
  loading: boolean;
  onArticleClick: (articleId: string) => void;
  onTagClick: (tag: string) => void;
}

/** Tag page: the Writing listing filtered by one tag, as `ls -ltr | grep "#tag"`. */
export function TaggedArticles({ tag, posts, loading, onArticleClick, onTagClick }: TaggedArticlesProps) {
  const steps = useMemo<TerminalStep[]>(() => {
    const filtered = posts.filter(p => p.tags?.includes(tag));
    return [
      { cmd: 'cd writing' },
      {
        cmd: `ls -ltr | grep "#${tag}"`,
        dir: '~/writing',
        out: (
          <PostListing
            posts={filtered}
            onArticle={onArticleClick}
            onTag={onTagClick}
            activeTag={tag}
            empty={`(no posts tagged #${tag})`}
          />
        ),
      },
    ];
  }, [tag, posts, onArticleClick, onTagClick]);

  return (
    <Terminal
      key={tag}   // a new tag replays the session
      title="yuan@blog: ~/writing — zsh"
      heading={`Posts tagged ${tag}`}
      steps={steps}
      finalDir="~/writing"
      ready={!loading}
    />
  );
}
