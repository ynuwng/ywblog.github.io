import { useMemo } from 'react';
import { Terminal, ICON, type TerminalStep } from './Terminal';

type NotFoundProps = {
  /** The command that "failed", e.g. `cd /foo` or `cat ~/writing/x.md`. */
  command: string;
  /** Its shell error, e.g. `cd: no such file or directory: /foo`. */
  error: string;
  onHome: () => void;
  onAbout: () => void;
};

/** 404 as a shell session: the failing command, then `ls ~` with the way back. */
export function NotFound({ command, error, onHome, onAbout }: NotFoundProps) {
  const steps = useMemo<TerminalStep[]>(() => {
    const link = (label: string, href: string, go: () => void) => (
      <a
        href={href}
        onClick={e => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          go();
        }}
      >
        {label}
      </a>
    );
    return [
      { cmd: command, out: <p className="term-error">{error}</p> },
      {
        cmd: 'ls ~',
        out: (
          <ul className="term-ls term-ls-links">
            <li><span className="term-icon" aria-hidden="true">{ICON.folder}</span> {link('writing/', '/', onHome)}</li>
            <li><span className="term-icon" aria-hidden="true">{ICON.folder}</span> {link('about/', '/about', onAbout)}</li>
          </ul>
        ),
      },
    ];
  }, [command, error, onHome, onAbout]);

  return <Terminal title="yuan@blog: ~ — zsh" heading="Page not found" steps={steps} />;
}
