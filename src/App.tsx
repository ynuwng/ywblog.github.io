import { BlogHeader } from './components/BlogHeader';
import { Writing } from './components/Writing';
import { NotFound } from './components/NotFound';
import { CommandLine } from './components/CommandLine';
import { Footer } from './components/Footer';
import { AdminGate } from './components/AdminGate';
import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useBlogPosts } from './hooks/useBlogPosts';
import { useBlogPost } from './hooks/useBlogPost';
import { useRouter } from './hooks/useRouter';
import { articlePath, articleSlug, findPostByArticleKey, resolveArticleKey } from './lib/articleSlugs';

// Sonner is only needed for admin toasts — exclude from production bundle entirely.
const DevToaster = import.meta.env.DEV
  ? lazy(() => import('sonner').then(m => ({ default: m.Toaster })))
  : null;

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  const stored = localStorage.getItem('theme') as Theme | null;
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const About           = lazy(() => import('./components/About').then(m => ({ default: m.About })));
const Article         = lazy(() => import('./components/Article').then(m => ({ default: m.Article })));
const TaggedArticles  = lazy(() => import('./components/TaggedArticles').then(m => ({ default: m.TaggedArticles })));
const Admin           = import.meta.env.DEV
  ? lazy(() => import('./components/Admin').then(m => ({ default: m.Admin })))
  : null;

// Route chunks are small; show nothing rather than flash a loading line.
const RouteFallback = () => null;

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  const {
    currentView, selectedArticle, selectedTag,
    navigate, goArticle, goTag,
  } = useRouter();

  const { blogPosts, refreshPosts, loading: loadingPosts } = useBlogPosts();

  const postInList = findPostByArticleKey(blogPosts, selectedArticle);
  const articleId = postInList?.id ?? resolveArticleKey(selectedArticle);

  const initialArticle = postInList?.content ? postInList : null;

  const { post: fetchedPost, loading: loadingArticle } = useBlogPost(
    currentView === 'article' ? articleId : null,
    initialArticle,
  );

  // fetchedPost has full content; fall back to list metadata when API is down
  const currentArticle = fetchedPost ?? postInList ?? null;
  // File name shown in the article's shell lines (`cat <slug>.md`).
  const articleFile = `${currentArticle ? articleSlug(currentArticle) : selectedArticle ?? 'article'}.md`;

  const goHome  = useCallback(() => navigate('home'), [navigate]);
  const goAbout = useCallback(() => navigate('about'), [navigate]);

  // Only articles (and the dev-only admin) follow the reader's theme. The
  // terminal pages (Writing, About, tags, 404) are always dark.
  const themed = currentView === 'admin'
    || (currentView === 'article' && (!!currentArticle || loadingPosts || loadingArticle));

  useEffect(() => {
    document.documentElement.classList.toggle('dark', !themed || theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme, themed]);

  useEffect(() => {
    if (currentView !== 'article' || !currentArticle || selectedArticle === currentArticle.id) return;
    window.history.replaceState(null, '', articlePath(currentArticle) + window.location.search + window.location.hash);
  }, [currentView, currentArticle, selectedArticle]);

  return (
    <div>
      {DevToaster && (
        <Suspense fallback={null}><DevToaster position="top-right" /></Suspense>
      )}
      <BlogHeader
        onNavigate={navigate}
        currentView={currentView}
        theme={theme}
        onToggleTheme={themed ? () => setTheme(t => t === 'dark' ? 'light' : 'dark') : undefined}
      />

      {/* Admin access button — dev only */}
      {import.meta.env.DEV && (
        <button
          onClick={() => navigate('admin')}
          title="Admin Panel"
          style={{
            position: 'fixed', bottom: '20px', right: '20px',
            width: '34px', height: '34px',
            borderRadius: '999px',
            background: 'var(--bg-surface)',
            color: 'var(--text-tertiary)',
            border: '0.5px solid var(--border-default)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', zIndex: 50,
            fontFamily: 'var(--font-mono)', fontSize: '16px', lineHeight: 1,
          }}
        >
          +
        </button>
      )}

      {currentView === 'home' ? (
        <Writing posts={blogPosts} loading={loadingPosts} onArticle={goArticle} onTag={goTag} />
      ) : currentView === 'about' ? (
        <Suspense fallback={<RouteFallback />}>
          <About />
        </Suspense>
      ) : currentView === 'article' ? (
        (loadingPosts || loadingArticle) && !currentArticle?.content ? (
          // Loading: the article's own `cat` line with a blinking cursor.
          <div className="article-page">
            <CommandLine cmd={`cat ${articleFile}`} cursor className="article-cmd" />
          </div>
        ) : currentArticle ? (
          <Suspense fallback={<RouteFallback />}>
            <Article post={currentArticle} onTagClick={goTag} onBack={goHome} />
          </Suspense>
        ) : (
          <NotFound
            key={selectedArticle ?? ''}
            command={`cat ~/writing/${articleFile}`}
            error={`cat: ~/writing/${articleFile}: No such file or directory`}
            onHome={goHome}
            onAbout={goAbout}
          />
        )
      ) : currentView === 'tagged' && selectedTag ? (
        <Suspense fallback={<RouteFallback />}>
          <TaggedArticles tag={selectedTag} posts={blogPosts} loading={loadingPosts} onArticleClick={goArticle} onTagClick={goTag} />
        </Suspense>
      ) : currentView === 'notfound' ? (
        <NotFound
          key={window.location.pathname}
          command={`cd ${decodeURI(window.location.pathname)}`}
          error={`cd: no such file or directory: ${decodeURI(window.location.pathname)}`}
          onHome={goHome}
          onAbout={goAbout}
        />
      ) : currentView === 'admin' && Admin ? (
        <AdminGate>
          <Suspense fallback={<RouteFallback />}>
            <Admin refreshPosts={refreshPosts} />
          </Suspense>
        </AdminGate>
      ) : null}

      <Footer />
    </div>
  );
}
