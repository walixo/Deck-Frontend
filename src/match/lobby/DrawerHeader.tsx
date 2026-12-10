/**
 * The way back out of a drawer.
 *
 * Match has no router — the whole app is one state machine inside `MatchApp` —
 * so a drawer is a view the lobby swaps to, and this is the only thing telling
 * anyone they can leave it. It stays at the top of the scroll rather than
 * sticking: the drawers are short, and a sticky bar over a 76px balance eats
 * the one thing the screen is for.
 */
export function DrawerHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-white/[0.07] text-[18px] leading-none text-white/80 transition-colors hover:bg-white/[0.12] hover:text-white"
      >
        <span aria-hidden="true">‹</span>
      </button>
      <h2 className="text-[20px] font-semibold tracking-[-0.03em]">{title}</h2>
    </div>
  );
}
