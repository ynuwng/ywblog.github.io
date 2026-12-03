import type { ReactNode } from 'react';
import { Prompt } from './Terminal';

type CommandLineProps = {
  /** Working directory shown in the prompt. */
  dir?: string;
  /** The command after the prompt. */
  cmd: ReactNode;
  /** Blinking block cursor after the command (e.g. while loading). */
  cursor?: boolean;
  className?: string;
};

/**
 * A single shell line outside the terminal window, used on editorial pages
 * (the article's `cat` line, its `cd ..` link, the loading state). Same
 * powerline prompt as the terminal, recoloured to the page's ink.
 */
export function CommandLine({ dir = '~/writing', cmd, cursor, className = '' }: CommandLineProps) {
  return (
    <span className={`cmd-line ${className}`.trim()}>
      <Prompt dir={dir} />
      <span className="cmd-text">{cmd}</span>
      {cursor && <span className="term-cursor is-blinking" aria-hidden="true" />}
    </span>
  );
}
