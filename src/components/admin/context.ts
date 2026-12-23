import { createContext, useContext } from 'react';

/** Where a page's count goes: a slot in the top bar, beside the title. */
export const CountSlot = createContext<HTMLElement | null>(null);

export interface ConfirmAsk {
  title: string;
  body?: string;
  /** What the button does, in a word or two: "Delete show". */
  action: string;
  danger?: boolean;
}

export interface ReasonAsk extends ConfirmAsk {
  label: string;
  hint?: string;
  minLength: number;
  maxLength: number;
}

export interface Ask {
  /** True if they went ahead. */
  confirm: (ask: ConfirmAsk) => Promise<boolean>;
  /** What they typed, trimmed, or null if they backed out. */
  reason: (ask: ReasonAsk) => Promise<string | null>;
}

export const AskContext = createContext<Ask | null>(null);

/** The admin's own dialogs, in place of the browser's confirm and prompt. */
export function useAsk(): Ask {
  const ask = useContext(AskContext);
  if (!ask) throw new Error('useAsk needs the admin shell above it');
  return ask;
}
