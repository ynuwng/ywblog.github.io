import { useState, useEffect, useCallback } from 'react';

export type ViewType = 'home' | 'about' | 'article' | 'tagged' | 'admin' | 'notfound';

// Retired routes (/archives, /categories, /tags, /category/*) fall through to
// home; any other unknown path is 'notfound' (a terminal 404).
const RETIRED = new Set(['archives', 'categories', 'tags', 'category']);

export function parsePath(): { view: ViewType; articleId?: string; tag?: string } {
  const parts = window.location.pathname
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean);

  if (parts.length === 0)                    return { view: 'home' };
  if (parts[0] === 'article' && parts[1])    return { view: 'article',  articleId: decodeURIComponent(parts[1]) };
  if (parts[0] === 'tag'     && parts[1])    return { view: 'tagged',   tag:       decodeURIComponent(parts[1]) };
  if (parts[0] === 'about')                  return { view: 'about' };
  if (import.meta.env.DEV && parts[0] === 'admin') return { view: 'admin' };
  if (RETIRED.has(parts[0]))                 return { view: 'home' };
  return { view: 'notfound' };
}

// Whether the latest navigation came from the browser's back/forward buttons
// (popstate) rather than a click or a fresh page load. Terminal pages read it
// when they mount: a page returned to through history shows its session
// already finished instead of typing it again.
let historyNavigation = false;
export function isHistoryNavigation() { return historyNavigation; }

function pushPath(path: string) {
  if (path !== window.location.pathname + window.location.search) {
    window.history.pushState(null, '', path);
  }
}

export function useRouter() {
  const initial = parsePath();
  const [currentView,      setCurrentView]      = useState<ViewType>(initial.view);
  const [selectedArticle,  setSelectedArticle]  = useState<string | null>(initial.articleId ?? null);
  const [selectedTag,      setSelectedTag]      = useState<string | null>(initial.tag ?? null);

  const syncFromLocation = useCallback(() => {
    const s = parsePath();
    setCurrentView(s.view);
    setSelectedArticle(s.articleId ?? null);
    setSelectedTag(s.tag ?? null);
  }, []);

  useEffect(() => {
    const onPop = () => { historyNavigation = true; syncFromLocation(); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [syncFromLocation]);

  /* Single navigation primitive for clicks: push the URL, then re-parse
     state. Back/forward goes through the popstate listener above. */
  const go = useCallback((path: string, scrollTop = false) => {
    historyNavigation = false;
    pushPath(path);
    syncFromLocation();
    if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [syncFromLocation]);

  // Stable callbacks, so pages that build terminal steps from them don't
  // rebuild those steps on every render.
  const navigate  = useCallback((view: ViewType) => go(view === 'home' ? '/' : `/${view}`), [go]);
  const goArticle = useCallback((id: string) => go(`/article/${encodeURIComponent(id)}`, true), [go]);
  const goTag     = useCallback((tag: string) => go(`/tag/${encodeURIComponent(tag)}`), [go]);

  return {
    currentView,
    selectedArticle,
    selectedTag,
    navigate,
    goArticle,
    goTag,
  };
}
