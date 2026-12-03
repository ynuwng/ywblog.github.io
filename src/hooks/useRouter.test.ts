import { afterEach, describe, expect, it } from 'vitest';
import { parsePath } from './useRouter';

const at = (path: string) => { window.history.replaceState(null, '', path); return parsePath(); };

describe('parsePath', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('maps the main views', () => {
    expect(at('/')).toEqual({ view: 'home' });
    expect(at('/about')).toEqual({ view: 'about' });
    expect(at('/article/abc-123')).toEqual({ view: 'article', articleId: 'abc-123' });
    expect(at('/tag/signal%20processing')).toEqual({ view: 'tagged', tag: 'signal processing' });
  });

  it('sends retired index pages home', () => {
    for (const p of ['/archives', '/tags', '/categories', '/category/quant']) expect(at(p).view).toBe('home');
  });

  it('marks any other path as not found', () => {
    expect(at('/nope').view).toBe('notfound');
    expect(at('/article').view).toBe('notfound');
    expect(at('/tag').view).toBe('notfound');
  });
});
