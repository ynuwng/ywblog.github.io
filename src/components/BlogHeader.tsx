import { Sun, Moon } from 'lucide-react';
import { ViewType as View } from '../hooks/useRouter';
import { PixelWordmark } from './PixelWordmark';

interface BlogHeaderProps {
  onNavigate: (view: View) => void;
  currentView: View;
  theme: 'light' | 'dark';
  /** Omitted on terminal pages, which are always dark. */
  onToggleTheme?: () => void;
}

const NAV_ITEMS: { key: View; label: string }[] = [
  { key: 'home',  label: 'writing' },
  { key: 'about', label: 'about' },
];

function effectiveNav(view: View): View {
  if (view === 'tagged' || view === 'article') return 'home';
  return view;
}

export function BlogHeader({ onNavigate, currentView, theme, onToggleTheme }: BlogHeaderProps) {
  const active = effectiveNav(currentView);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        {/* Wordmark — the name in pixel lettering */}
        <button onClick={() => onNavigate('home')} className="wordmark" aria-label="Yuan Wang, home">
          <PixelWordmark />
        </button>

        <div className="header-actions">
          <nav className="site-nav">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className={`nav-link ${active === item.key ? 'is-active' : ''}`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          {onToggleTheme && (
          <button
            onClick={onToggleTheme}
            className="icon-btn"
            aria-label="Toggle theme"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          )}
        </div>
      </div>
    </header>
  );
}
