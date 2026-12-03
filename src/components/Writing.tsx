import { useMemo } from 'react';
import { BlogPost } from '../types';
import { articlePath } from '../lib/articleSlugs';
import { formatMixedText, textLang } from '../lib/mixedTypography';
import { Terminal, type TerminalStep } from './Terminal';

type WritingProps = {
  posts: BlogPost[];
  loading: boolean;
  onArticle: (id: string) => void;
  onTag: (tag: string) => void;
};

function shortDate(s: string) {
  const d = new Date(s);
  return `${d.toLocaleDateString('en-US', { month: 'short' })} ${String(d.getDate()).padStart(2, '0')}`;
}

function Listing({ posts, onArticle, onTag }: Omit<WritingProps, 'loading'>) {
  const years = useMemo(() => {
    const byYear = new Map<number, BlogPost[]>();
    [...posts]
      .sort((a, b) => +new Date(a.date) - +new Date(b.date))   // oldest first: newest sits by the prompt
      .forEach(p => {
        const y = new Date(p.date).getFullYear();
        byYear.set(y, [...(byYear.get(y) ?? []), p]);
      });
    return [...byYear.entries()];
  }, [posts]);

  if (!posts.length) return <p>No articles yet.</p>;

  return (
    <div className="term-posts">
      <p className="term-dim">total {posts.length}</p>
      {years.map(([year, list]) => (
        <section key={year} className="term-year">
          <h2 className="term-year-head">── {year} ──</h2>
          <ol>
            {list.map(post => {
              const title = formatMixedText(post.title);
              const excerpt = post.excerpt ? formatMixedText(post.excerpt) : '';
              return (
                <li key={post.id} className="term-post">
                  <span className="term-post-date">{shortDate(post.date)}</span>
                  <div>
                    <a
                      className="term-post-title"
                      href={articlePath(post)}
                      lang={textLang(title)}
                      onClick={e => {
                        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        onArticle(post.id);
                      }}
                    >
                      {title}
                    </a>
                    {excerpt && <p className="term-post-desc" lang={textLang(excerpt)}>{excerpt}</p>}
                    <p className="term-post-meta">
                      {post.tags?.map(tag => (
                        <button key={tag} type="button" className="term-tag" onClick={() => onTag(tag)}>
                          #{tag}
                        </button>
                      ))}
                      {post.readTime && <span className="term-dim">{post.readTime}</span>}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

export function Writing({ posts, loading, onArticle, onTag }: WritingProps) {
  const steps = useMemo<TerminalStep[]>(() => [
    { cmd: 'cd writing' },
    { cmd: 'ls -ltr', dir: '~/writing', out: <Listing posts={posts} onArticle={onArticle} onTag={onTag} /> },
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
