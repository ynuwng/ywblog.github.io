import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { PostListing } from './PostListing';
import type { BlogPost } from '../types';

const post = (id: string, date: string, tags: string[] = []): BlogPost => ({
  id, title: `Post ${id}`, date, author: 'Yuan Wang', excerpt: `About ${id}`, readTime: '5 min read', tags, category: 'Quant',
});
const noop = () => {};
const html = (el: ReactElement) => {
  const div = document.createElement('div');
  div.innerHTML = renderToStaticMarkup(el);
  return div;
};

describe('PostListing', () => {
  it('lists posts oldest first, grouped by year, newest last (by the prompt)', () => {
    const dom = html(<PostListing posts={[post('b', '2026-03-01'), post('a', '2025-12-31'), post('c', '2026-06-07')]} onArticle={noop} onTag={noop} />);
    expect([...dom.querySelectorAll('.term-year-head')].map(h => h.textContent)).toEqual(['── 2025 ──', '── 2026 ──']);
    expect([...dom.querySelectorAll('.term-post-title')].map(a => a.textContent)).toEqual(['Post a', 'Post b', 'Post c']);
    expect(dom.querySelector('.term-dim')?.textContent).toBe('total 3');
  });

  it('links each title to its article and renders tags as #buttons', () => {
    const dom = html(<PostListing posts={[post('x', '2026-01-01', ['vol', 'quant'])]} onArticle={noop} onTag={noop} />);
    expect(dom.querySelector('.term-post-title')?.getAttribute('href')).toBe('/article/x');
    expect([...dom.querySelectorAll('.term-tag')].map(b => b.textContent)).toEqual(['#vol', '#quant']);
  });

  it('highlights the active tag', () => {
    const dom = html(<PostListing posts={[post('x', '2026-01-01', ['vol', 'quant'])]} onArticle={noop} onTag={noop} activeTag="quant" />);
    const active = dom.querySelectorAll('.term-tag.is-active');
    expect(active).toHaveLength(1);
    expect(active[0].textContent).toBe('#quant');
    expect(active[0].getAttribute('aria-current')).toBe('true');
  });

  it('shows the empty message when there are no posts', () => {
    const dom = html(<PostListing posts={[]} onArticle={noop} onTag={noop} empty="(none)" />);
    expect(dom.textContent).toBe('(none)');
  });
});
