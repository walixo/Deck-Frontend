import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Textarea } from '@/components/ui/Field';
import { AskContext, type Ask, type ConfirmAsk, type ReasonAsk } from './context';
import { Button } from './ui';

type Open =
  | { kind: 'confirm'; ask: ConfirmAsk; done: (answer: boolean) => void }
  | { kind: 'reason'; ask: ReasonAsk; done: (answer: string | null) => void };

/**
 * One dialog for the whole staff area.
 *
 * Asked for with a promise, so a page reads the same as it did with
 * `window.confirm` — but styled, and with the button saying what it does. It is
 * a native modal `<dialog>`, which brings the focus trap and Escape with it.
 */
export function AskProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);

  const ask = useMemo<Ask>(
    () => ({
      confirm: (entry) => new Promise((done) => setOpen({ kind: 'confirm', ask: entry, done })),
      reason: (entry) => new Promise((done) => setOpen({ kind: 'reason', ask: entry, done })),
    }),
    [],
  );

  const finish = useCallback(
    (answer: string | null) => {
      if (!open) return;
      if (open.kind === 'confirm') open.done(answer !== null);
      else open.done(answer);
      setOpen(null);
    },
    [open],
  );

  return (
    <AskContext value={ask}>
      {children}
      {open && <AskDialog open={open} onFinish={finish} />}
    </AskContext>
  );
}

function AskDialog({ open, onFinish }: { open: Open; onFinish: (answer: string | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState('');

  useEffect(() => {
    const dialog = ref.current;
    const from = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (from instanceof HTMLElement) from.focus();
    };
  }, []);

  const { ask } = open;
  const short = open.kind === 'reason' && text.trim().length < open.ask.minLength;

  return (
    <dialog
      ref={ref}
      aria-labelledby="ask-title"
      onCancel={(event) => {
        event.preventDefault();
        onFinish(null);
      }}
      onClick={(event) => event.target === ref.current && onFinish(null)}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] animate-[admin-pop_0.2s_ease-out] rounded-2xl border border-line bg-surface p-0"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!short) onFinish(text.trim());
        }}
        className="space-y-4 p-6"
      >
        <div>
          <h2 id="ask-title" className="text-lg tracking-[-0.02em] text-pretty">
            {ask.title}
          </h2>
          {ask.body && <p className="mt-2 text-sm leading-relaxed text-muted">{ask.body}</p>}
        </div>
        {open.kind === 'reason' && (
          <Textarea
            label={open.ask.label}
            hint={open.ask.hint}
            rows={3}
            maxLength={open.ask.maxLength}
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onFinish(null)}>
            Cancel
          </Button>
          <Button type="submit" variant={ask.danger ? 'danger' : 'primary'} disabled={short}>
            {ask.action}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
