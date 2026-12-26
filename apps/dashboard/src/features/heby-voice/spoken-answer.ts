/*
 * heby-voice/spoken-answer.ts — which answer is read aloud, when, and only once.
 *
 * Browser-free: it holds ids and one timer, and reaches the speech engine only through its port.
 */

import type { HebyVoiceState } from "./contracts";
import type { HebyVoiceLanguage } from "./language";
import { selectSpokenAnswer, type SpeakableTurn } from "./transcript";

export interface SpokenAnswer {
  readonly id: string;
  /** The answer as it is shown on screen. */
  readonly text: string;
  /** The answer just given here. One from a reopened conversation is read only when the person turns the voice on. */
  readonly live: boolean;
}

/** The newest Heby turn on screen, as something that can be read aloud once. */
export function spokenAnswerOf(
  turns: readonly (SpeakableTurn & { readonly key: string; readonly durable: boolean; readonly historical?: boolean })[],
): SpokenAnswer | null {
  const text = selectSpokenAnswer(turns);
  const turn = turns.findLast((candidate) => candidate.role === "heby");
  if (text === null || !turn) return null;
  // Every unsaved turn has the same key, so the text tells them apart; an identical one is not read again.
  return { id: turn.durable ? turn.key : `${turn.key}:${text}`, text, live: turn.historical === false };
}

export interface SpeechCallbacks {
  readonly onStarted: () => void;
  readonly onEnded: () => void;
  readonly onFailed: () => void;
}

export interface SpokenAnswerPort extends SpeechCallbacks {
  readonly speak: (text: string, language: HebyVoiceLanguage, callbacks: SpeechCallbacks) => void;
  readonly stop: () => void;
}

export interface SpokenAnswerSituation {
  readonly answer: SpokenAnswer | null;
  readonly outputEnabled: boolean;
  readonly state: HebyVoiceState;
  readonly language: HebyVoiceLanguage;
}

export interface SpokenAnswerPlayer {
  /** Read the answer if it is due. Called on every change; an answer already read is never read again. */
  readonly sync: (situation: SpokenAnswerSituation) => void;
  /** The person turned spoken answers on with this answer on screen. */
  readonly turnedOn: (answer: SpokenAnswer | null) => void;
  readonly stop: () => void;
}

/** Some browsers neither start nor refuse. A voice that has not begun by now is reported. */
export const SPEECH_START_LIMIT_MS = 5000;

/** From the disclosure until the transcript is delivered, Heby stays silent. */
const MICROPHONE_TURN: ReadonlySet<HebyVoiceState> = new Set(["disclosure", "requesting", "listening", "transcribing"]);

export function createSpokenAnswerPlayer(port: SpokenAnswerPort, startLimitMs = SPEECH_START_LIMIT_MS): SpokenAnswerPlayer {
  const read = new Set<string>();
  let asked: string | null = null;
  /** Never heard: turning the voice on again may read it. */
  let unheard: string | null = null;
  /** Arrived during the microphone's turn, and still due if Heby moves to its other surface meanwhile. */
  let due: string | null = null;
  let current: { readonly id: string; started: boolean; readonly timer: ReturnType<typeof setTimeout> } | null = null;

  const release = () => {
    if (current) clearTimeout(current.timer);
    current = null;
  };

  const stop = () => {
    if (current && !current.started) unheard = current.id;
    release();
    port.stop();
  };

  const play = (answer: SpokenAnswer, language: HebyVoiceLanguage) => {
    release();
    read.add(answer.id);
    const fail = () => {
      release();
      unheard = answer.id;
      port.onFailed();
    };
    const attempt = {
      id: answer.id,
      started: false,
      timer: setTimeout(() => {
        port.stop();
        fail();
      }, startLimitMs),
    };
    current = attempt;
    // A replaced or stopped reading still reports its end; only the current one counts.
    const ifCurrent = (act: () => void) => () => {
      if (current === attempt) act();
    };
    port.speak(answer.text, language, {
      onStarted: ifCurrent(() => {
        attempt.started = true;
        if (unheard === answer.id) unheard = null;
        clearTimeout(attempt.timer);
        port.onStarted();
      }),
      onEnded: ifCurrent(() => {
        if (!attempt.started) return fail();
        release();
        port.onEnded();
      }),
      onFailed: ifCurrent(fail),
    });
  };

  return {
    sync({ answer, outputEnabled, state, language }) {
      if (MICROPHONE_TURN.has(state)) {
        if (current) {
          // The microphone cut it off before it began, so it is still due.
          if (!current.started) {
            read.delete(current.id);
            due = current.id;
          }
          stop();
        }
        if (outputEnabled && answer?.live) due = answer.id;
        return;
      }
      if (!outputEnabled || !answer || read.has(answer.id)) return;
      if (answer.live || asked === answer.id || due === answer.id) play(answer, language);
    },
    turnedOn(answer) {
      asked = answer?.id ?? null;
      if (asked !== null && asked === unheard) read.delete(asked);
    },
    stop,
  };
}
