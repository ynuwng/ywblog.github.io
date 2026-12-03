import { useMemo } from 'react';
import { BlogPost } from '../types';
import { articlePath } from '../lib/articleSlugs';
import { formatMixedText, textLang } from '../lib/mixedTypography';

type PostListingProps = {
  posts: BlogPost[];
  onArticle: (id: string) => void;
  onTag: (tag: string) => void;
  /** Tag to highlight (the tag page's filter). */
  activeTag?: string;
  /** Shown instead of the listing when there are no posts. */
  empty?: string;
};

function shortDate(s: string) {
  const d = new Date(s);
  return `${d.toLocaleDateString('en-US', { month: 'short' })} ${String(d.getDate()).padStart(2, '0')}`;
}

/** `ls -ltr` output: posts grouped by year, oldest first so the newest sits by the prompt. */
export function PostListing({ posts, onArticle, onTag, activeTag, empty = 'No articles yet.' }: PostListingProps) {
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

  if (!posts.length) return <p className="term-dim">{empty}</p>;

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
                        <button
                          key={tag}
                          type="button"
                          className={`term-tag${tag === activeTag ? ' is-active' : ''}`}
                          aria-current={tag === activeTag ? 'true' : undefined}
                          onClick={() => onTag(tag)}
                        >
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
