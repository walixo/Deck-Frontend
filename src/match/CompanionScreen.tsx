import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { naira } from './credit';
import {
  CompanionCall,
  type CompanionCost,
  type CompanionEnded,
  type CompanionMeter,
} from './companionCall';
import { DrawerHeader } from './lobby/DrawerHeader';
import { matchApi, type MatchCompanion } from './matchApi';
import { CARD, LABEL, LINK, PILL, PRIMARY, QUIET } from './styles';
import { VoiceOrb } from './VoiceOrb';

/**
 * Talking to an AI companion: who they are and what they remember, the call,
 * and what it came to. It says they are an AI on every one of those, and the
 * price before anything is charged.
 */

type Stage = 'before' | 'calling' | 'live' | 'after';

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const WHY: Record<CompanionEnded['reason'], string> = {
  left: '',
  credit: 'Your credit ran out.',
  limit: 'That’s today’s limit for AI calls. Come back tomorrow.',
  lost: 'The connection dropped. You only paid for the time you had.',
  failed: 'The call couldn’t connect. You weren’t charged.',
  replaced: 'You started another call somewhere else.',
  age: 'Match is only for people 18 and over.',
  restart: 'Match restarted. You only paid for the time you had.',
};

export function CompanionScreen({
  companion,
  secondMinor,
  creditMinor,
  onBack,
  onTopUp,
  onForgot,
  onSpent,
  onNotice,
}: {
  companion: MatchCompanion;
  secondMinor: number;
  creditMinor: number;
  onBack: () => void;
  onTopUp: () => void;
  /** Their notes were cleared. */
  onForgot: () => void;
  /** A call ended: the balance and the notes may have changed. */
  onSpent: () => void;
  onNotice: (text: string) => void;
}) {
  const [stage, setStage] = useState<Stage>('before');
  const [meter, setMeter] = useState<CompanionMeter | null>(null);
  const [caption, setCaption] = useState('');
  const [ended, setEnded] = useState<CompanionEnded | null>(null);
  const [muted, setMuted] = useState(false);
  const call = useRef<CompanionCall | null>(null);
  /* Counts tries. A call still being set up is let go if its number has passed. */
  const attempt = useRef(0);
  useEffect(
    () => () => {
      attempt.current++;
      call.current?.drop();
    },
    [],
  );

  /* The tile is well down the lobby, and each stage is its own page. */
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [stage]);

  const minuteMinor = secondMinor * 60;
  const short = creditMinor < minuteMinor;

  /** Before they answer there is no call to end, so this just goes back. */
  const cancel = () => {
    attempt.current++;
    call.current?.drop();
    setStage('before');
  };

  const start = async () => {
    const number = ++attempt.current;
    const cancelled = () => attempt.current !== number;
    call.current = null;
    /* Made in the tap itself: iPhones keep sound off otherwise. */
    const context = new AudioContext();
    void context.resume().catch(() => undefined);
    const stop = () => void context.close().catch(() => undefined);
    setStage('calling');
    setMeter(null);
    setCaption('');
    setMuted(false);
    let mic: MediaStream;
    try {
      mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      stop();
      if (cancelled()) return;
      onNotice('Match can’t hear you. Allow Microphone for this site, then call again.');
      setStage('before');
      return;
    }
    if (cancelled()) {
      for (const track of mic.getTracks()) track.stop();
      stop();
      return;
    }
    const mine = new CompanionCall(context, mic, {
      onLive: () => setStage('live'),
      onMeter: setMeter,
      onCaption: setCaption,
      onEnded: (result) => {
        setEnded(result);
        setStage('after');
        onSpent();
      },
    });
    call.current = mine;
    try {
      const { ticket, url } = await matchApi.callCompanion(companion.id);
      if (cancelled()) return;
      await mine.start(ticket, url);
    } catch (error) {
      mine.drop();
      if (cancelled()) return;
      onNotice(error instanceof Error ? error.message : 'The call couldn’t start. Try again.');
      setStage('before');
    }
  };

  const forget = async () => {
    try {
      await matchApi.forgetCompanion(companion.id);
      onForgot();
    } catch {
      onNotice('That didn’t clear. Try again.');
    }
  };

  if (stage === 'calling' || stage === 'live') {
    const low = stage === 'live' && meter !== null && meter.leftSeconds <= 30;
    return (
      <div className="text-center">
        <VoiceOrb voice={call} muted={muted} className="mx-auto size-[min(17rem,72vw)]" />
        <h2 className="mt-3 text-[26px] font-semibold tracking-[-0.04em]">{companion.name}</h2>
        <p className="mt-1 text-[14px] text-white/60">AI companion</p>
        <p className="mt-5 font-mono text-[44px] font-medium leading-none tabular-nums">
          {stage === 'calling' ? '…' : clock(meter?.seconds ?? 0)}
        </p>
        <p
          className={cn('mt-2 text-[14px] tabular-nums', low ? 'text-[#ff9c7a]' : 'text-white/60')}
        >
          {stage === 'calling'
            ? 'Calling. You pay from when they answer.'
            : low
              ? `About ${meter.leftSeconds} seconds left`
              : `${naira(meter?.spentMinor ?? 0)} spent, ${naira(meter?.balanceMinor ?? creditMinor)} left`}
        </p>
        <p
          className="mx-auto mt-6 flex min-h-[4.5rem] max-w-sm items-center justify-center text-balance text-[17px] leading-snug text-white/85"
          aria-live="off"
        >
          {caption.length > 180 ? `…${caption.slice(-180)}` : caption}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {stage === 'live' && (
            <button
              type="button"
              aria-pressed={muted}
              onClick={() => {
                call.current?.mute(!muted);
                setMuted(!muted);
              }}
              className={QUIET}
            >
              {muted ? 'Unmute' : 'Mute'}
            </button>
          )}
          <button
            type="button"
            onClick={() => (stage === 'live' ? call.current?.leave() : cancel())}
            className={cn(PILL, 'bg-[#ff7a59]/[0.22] text-[#f4f2ee] hover:bg-[#ff7a59]/[0.32]')}
          >
            {stage === 'live' ? 'End call' : 'Cancel'}
          </button>
        </div>
        {meter?.cost && <CostCard cost={meter.cost} seconds={meter.seconds} paid={secondMinor} />}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DrawerHeader title={companion.name} onBack={onBack} />
      {stage === 'after' && (
        <section className={cn(CARD, 'text-center')} role="status">
          <p className="text-[28px] font-semibold tracking-[-0.04em] tabular-nums">
            {ended?.seconds ? `${clock(ended.seconds)} with ${companion.name}` : 'Call ended'}
          </p>
          <p className="mt-1 text-[15px] text-white/65 tabular-nums">
            {ended
              ? `${naira(ended.spentMinor)} spent, ${naira(ended.balanceMinor)} left`
              : 'The connection dropped. You only pay for the time you had.'}
          </p>
          {ended && WHY[ended.reason] && (
            <p className="mt-2 text-[14px] text-white/65">{WHY[ended.reason]}</p>
          )}
          {ended?.cost && ended.seconds > 0 && (
            <CostCard cost={ended.cost} seconds={ended.seconds} paid={secondMinor} />
          )}
        </section>
      )}
      <section className="text-center">
        <p className="text-[clamp(1.75rem,8vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.045em]">
          {companion.about}
        </p>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-white/65">
          {companion.name} is an AI, not a person. Talk about anything, any time of day.
        </p>
        {short ? (
          <button type="button" onClick={onTopUp} className={cn(PRIMARY, 'mt-7 w-full max-w-xs')}>
            Top up to call
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void start()}
            className={cn(PRIMARY, 'mt-7 w-full max-w-xs')}
          >
            Call {companion.name}
          </button>
        )}
        <p className="mt-3 text-[14px] text-white/65 tabular-nums">
          {naira(secondMinor)} a second ({naira(minuteMinor)} a minute). You have{' '}
          {naira(creditMinor)}.
        </p>
      </section>
      <section className={CARD}>
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-[16px] font-semibold tracking-[-0.02em]">
            What {companion.name} remembers
          </h3>
          {companion.notes && (
            <button type="button" onClick={() => void forget()} className={LINK}>
              Clear
            </button>
          )}
        </div>
        <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-white/70">
          {companion.notes || 'Nothing yet. After a call, a few short notes appear here.'}
        </p>
        <p className="mt-4 text-[13px] leading-relaxed text-white/55">
          During a call your voice goes through Match to Google’s AI, which answers. Match keeps
          only these notes. Google may keep what was said for up to 55 days to check for misuse.{' '}
          <a
            href="/privacy"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            How it works
          </a>
        </p>
      </section>
    </div>
  );
}

/** For testing: what a call costs Deck against what it brings in. */
function CostCard({
  cost,
  seconds,
  paid,
}: {
  cost: CompanionCost;
  seconds: number;
  /** What the caller pays a second, kobo. */
  paid: number;
}) {
  const perMinute = seconds > 0 ? (cost.minor / seconds) * 60 : 0;
  const rows = [
    ['Google, this call', naira(cost.minor)],
    ['Google, per minute', naira(Math.round(perMinute))],
    ['They pay, per minute', naira(paid * 60)],
    ['Context at the 95% discount', `${Math.round(cost.cachedShare * 100)}%`],
    ['Tokens', cost.tokens.toLocaleString()],
  ];
  return (
    <div className="mx-auto mt-7 max-w-xs rounded-[18px] border border-dashed border-white/20 p-4 text-left">
      <p className={LABEL}>Test meter</p>
      <dl className="mt-2 space-y-1 text-[14px] tabular-nums">
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4">
            <dt className="text-white/65">{name}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
