/*
 * heby-visualizer.tsx — what Heby is doing right now: a small mark, a dot and the words.
 *
 * EXPERIENCE-2-F2A replaced the animated orb. The contract it carried is unchanged:
 *  - The state is REAL UI/runtime state, never a simulation, and it is always written in words;
 *    colour and motion never carry it alone.
 *  - The dot moves in two states only: it pulses while a request is genuinely in flight, and while
 *    `listening` its size follows the MEASURED microphone level. Nothing else runs on a clock.
 *  - `unavailable` is still and muted.
 * Pure presentation: no audio API, no randomness, no time.
 */

/** Every state is a fact the surface was given. See heby-presence.ts for who decides. */
export type HebyPresenceState = "idle" | "composing" | "responding" | "listening" | "speaking" | "unavailable";

export interface HebyVisualizerProps {
  /** The real UI/runtime state. Never a simulation. */
  readonly state: HebyPresenceState;
  /**
   * Normalized 0–1 amplitude MEASURED from a real microphone stream. Read only while `listening`;
   * ignored in every other state. Omitted means silence, which is also what 0 means.
   */
  readonly audioLevel?: number;
  /** Hide the words (only where the surface has no room; the accessible name still states them). */
  readonly captionHidden?: boolean;
}

/** Human-readable state copy. Text, so state is never conveyed by colour or motion alone. */
const STATE_CAPTION: Record<HebyPresenceState, string> = {
  idle: "Ready",
  composing: "Waiting for your message",
  responding: "Working on your question",
  listening: "Listening",
  speaking: "Speaking the answer",
  unavailable: "Not available right now",
};

/**
 * The accessible name. Each one describes exactly what is happening — `listening` is stated only
 * when a microphone stream is genuinely open, and disappears the moment it closes.
 */
const STATE_LABEL: Record<HebyPresenceState, string> = {
  idle: "Heby is ready for a question",
  composing: "Heby is waiting for you to finish typing",
  responding: "Heby is working on your question",
  listening: "Heby is listening to your microphone",
  speaking: "Heby is speaking the answer aloud",
  unavailable: "Heby is not available right now",
};

/** Clamp to the declared contract. An out-of-range or non-finite level becomes silence, not motion. */
function clampAudioLevel(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  return value > 1 ? 1 : Math.round(value * 1000) / 1000;
}

export function HebyMark({ className }: { readonly className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className}>
      <path
        d="M5 4v16M19 4v16M5 12c4.5-5 9.5 5 14 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HebyVisualizer(props: HebyVisualizerProps) {
  const { state, captionHidden = false } = props;
  const still = state === "unavailable";
  /* THE ONE PLACE `audioLevel` IS READ, gated on the single state with a live measurement. */
  const audio = state === "listening" ? clampAudioLevel(props.audioLevel) : 0;

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        role="img"
        aria-label={STATE_LABEL[state]}
        data-heby-presence={state}
        data-heby-audio={audio}
        style={{ "--heby-audio": audio } as React.CSSProperties}
        className={`flex shrink-0 items-center gap-1.5 ${still ? "text-fg-muted" : "text-(--heby-presence)"}`}
      >
        <HebyMark className="size-4.5" />
        <span
          aria-hidden="true"
          className={`size-1.5 rounded-full bg-current ${
            state === "responding" ? "motion-safe:animate-pulse" : state === "listening" ? "heby-audio-scale" : ""
          }`}
        />
      </span>
      {captionHidden ? null : (
        <p aria-live="polite" className="truncate text-xs text-fg-secondary">
          {STATE_CAPTION[state]}
        </p>
      )}
    </div>
  );
}
