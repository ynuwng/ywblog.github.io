import React from 'react';
import { BlogPost as BlogPostType } from '../types';
import { articlePath } from '../lib/articleSlugs';
import { formatMixedText, textLang } from '../lib/mixedTypography';

interface BlogPostProps {
  post: BlogPostType;
  onClick?: () => void;
  onTagClick?: (tag: string) => void;
}

/**
 * Flat post row used on Home and TaggedArticles.
 * 56px mono date column · serif title + description · `·`-separated mono meta strip.
 */
export function BlogPost({ post, onClick, onTagClick }: BlogPostProps) {
  const { day, month } = formatDate(post.date);
  const meta: React.ReactNode[] = [];

  post.tags?.forEach((tag, i) => {
    if (i > 0) meta.push(<span className="sep" key={`s-${i}`}>·</span>);
    meta.push(
      onTagClick ? (
        <button
          key={`t-${tag}`}
          className="post-tag"
          onClick={(e) => { e.stopPropagation(); onTagClick(tag); }}
          style={{ background: 'none', border: 0, padding: 0, font: 'inherit', cursor: 'pointer' }}
        >
          {tag}
        </button>
      ) : (
        <span key={`t-${tag}`} className="post-tag">{tag}</span>
      )
    );
  });
  if (post.readTime) {
    if (meta.length) meta.push(<span className="sep" key="s-rt">·</span>);
    meta.push(<span key="rt">{post.readTime}</span>);
  }

  const title = formatMixedText(post.title);
  const excerpt = post.excerpt ? formatMixedText(post.excerpt) : '';

  return (
    <article className="post-row fade-in">
      <div className="post-date">
        {month} {day}
      </div>
      <div className={`post-body${post.cover ? ' has-cover' : ''}`}>
        <h2 className="post-title" lang={textLang(title)}>
          <a href={articlePath(post)} onClick={(e) => {
            if (!onClick || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onClick();
          }}>{title}</a>
        </h2>
        {excerpt && <p className="post-desc" lang={textLang(excerpt)}>{excerpt}</p>}
        {post.cover && (
          <img className="post-cover" src={post.cover} alt="" loading="lazy" decoding="async" width={120} height={80} />
        )}
        {meta.length > 0 && (
          <div className="post-meta-row">{meta}</div>
        )}
      </div>
    </article>
  );
}

function formatDate(s: string) {
  const d = new Date(s);
  const month = d.toLocaleDateString('en-US', { month: 'short' });
  const day = String(d.getDate()).padStart(2, '0');
  return { day, month };
}
