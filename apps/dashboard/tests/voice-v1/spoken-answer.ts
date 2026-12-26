/* Spoken answers: which answer is read aloud, when, and only once. The speech engine here is a fake. */
import assert from "node:assert/strict";
import { createSpokenAnswerPlayer, hebyVoiceFailureText, spokenAnswerOf, type HebyVoiceState, type SpokenAnswer } from "@/features/heby-voice";
import { buildTurns, withLatestExchange } from "@/components/layout/heby/heby-thread";

const LIMIT = 20;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function harness() {
  const log: string[] = [];
  const engine: { onStarted: () => void; onEnded: () => void; onFailed: () => void }[] = [];
  const player = createSpokenAnswerPlayer(
    {
      speak: (text, language, callbacks) => {
        log.push(`speak ${text} ${language}`);
        engine.push(callbacks);
      },
      stop: () => log.push("stop"),
      onStarted: () => log.push("started"),
      onEnded: () => log.push("ended"),
      onFailed: () => log.push("failed"),
    },
    LIMIT,
  );
  const sync = (answer: SpokenAnswer | null, outputEnabled = true, state: HebyVoiceState = "idle") =>
    player.sync({ answer, outputEnabled, state, language: "tr" });
  const spoken = () => log.filter((line) => line.startsWith("speak "));
  return { log, engine, player, sync, spoken };
}

const A: SpokenAnswer = { id: "a", text: "A", live: true };
const B: SpokenAnswer = { id: "b", text: "B", live: true };
const OLD: SpokenAnswer = { id: "old", text: "OLD", live: false };

async function main() {
  // Off is silent; turning it on reads the answer already on screen.
  {
    const h = harness();
    h.sync(A, false);
    assert.deepEqual(h.spoken(), []);
    h.player.turnedOn(A);
    h.sync(A);
    assert.deepEqual(h.spoken(), ["speak A tr"]);
  }
  // Once: re-renders, a finished reading, off and on again, or a return to it never read it twice.
  {
    const h = harness();
    h.sync(A);
    h.sync({ ...A });
    h.engine[0]!.onStarted();
    h.sync(A, true, "speaking");
    h.engine[0]!.onEnded();
    h.sync(A);
    h.player.stop();
    h.player.turnedOn(A);
    h.sync(A);
    h.sync(B);
    h.engine[1]!.onStarted();
    h.engine[1]!.onEnded();
    h.sync(A);
    assert.deepEqual(h.spoken(), ["speak A tr", "speak B tr"]);
  }
  // Opening an old conversation reads nothing by itself; the person turning it on does.
  {
    const h = harness();
    h.sync(OLD);
    assert.deepEqual(h.spoken(), []);
    h.player.turnedOn(OLD);
    h.sync(OLD);
    assert.deepEqual(h.spoken(), ["speak OLD tr"]);
  }
  // Nothing is spoken from the disclosure until the microphone has closed; then the answer is read.
  {
    const h = harness();
    for (const state of ["disclosure", "requesting", "listening", "transcribing"] as const) h.sync(A, true, state);
    assert.deepEqual(h.log, []);
    h.sync(A, true, "review");
    assert.deepEqual(h.spoken(), ["speak A tr"]);
  }
  // The microphone opening before the voice began silences it, and the answer is still read later.
  {
    const h = harness();
    h.sync(A);
    h.sync(A, true, "requesting");
    assert.equal(h.log.at(-1), "stop");
    h.engine[0]!.onFailed();
    assert.ok(!h.log.includes("failed"), "a reading that was cancelled is not a failure");
    h.sync(A, true, "review");
    assert.deepEqual(h.spoken(), ["speak A tr", "speak A tr"]);
  }
  // Interrupted or stopped after it began: it was heard, so it stays read.
  {
    const h = harness();
    h.sync(A);
    h.engine[0]!.onStarted();
    h.sync(A, true, "requesting");
    h.sync(A, true, "review");
    assert.equal(h.spoken().length, 1);
    h.sync(B);
    h.engine[1]!.onStarted();
    h.player.stop();
    h.engine[1]!.onFailed();
    h.sync(B);
    assert.equal(h.spoken().length, 2);
    assert.equal(h.log.at(-1), "stop", "the stop is the last thing that happened, with no warning");
  }
  // A newer answer replaces the current one, whose late events change nothing.
  {
    const h = harness();
    h.sync(A);
    h.engine[0]!.onStarted();
    h.sync(B);
    h.engine[0]!.onFailed();
    h.engine[0]!.onEnded();
    assert.deepEqual(h.log, ["speak A tr", "started", "speak B tr"]);
  }
  // A voice that never begins is reported once and not retried until the person turns it on again.
  {
    const h = harness();
    h.sync(A);
    await wait(LIMIT * 3);
    assert.deepEqual(h.log, ["speak A tr", "stop", "failed"]);
    h.engine[0]!.onStarted();
    h.sync(A);
    assert.deepEqual(h.log, ["speak A tr", "stop", "failed"]);
    h.player.turnedOn(A);
    h.sync(A);
    h.engine[1]!.onStarted();
    await wait(LIMIT * 3);
    assert.deepEqual(h.log.slice(3), ["speak A tr", "started"], "a voice that began is never timed out");
  }
  // An immediate refusal, or an ending before any sound, is a failure too.
  for (const event of ["onFailed", "onEnded"] as const) {
    const h = harness();
    h.sync(A);
    h.engine[0]![event]();
    await wait(LIMIT * 3);
    assert.deepEqual(h.log, ["speak A tr", "failed"]);
  }
  // Stop pressed after a newer answer replaced the reading but before its voice began: silence, not a restart.
  {
    const h = harness();
    h.sync(A);
    h.engine[0]!.onStarted();
    h.sync(B, true, "speaking");
    h.player.stop();
    h.sync(B);
    assert.deepEqual(h.log, ["speak A tr", "started", "speak B tr", "stop"]);
    h.player.turnedOn(B);
    h.sync(B);
    assert.equal(h.spoken().length, 3, "it was never heard, so turning the voice on again reads it");
  }
  // Failed, or cut off by the microphone before it began, then heard in full: from then on it is read.
  for (const cut of [(h: ReturnType<typeof harness>) => h.engine[0]!.onFailed(), (h: ReturnType<typeof harness>) => h.sync(A, true, "requesting")]) {
    const h = harness();
    h.sync(A);
    cut(h);
    h.player.turnedOn(A);
    h.sync(A, true, "review");
    h.engine[1]!.onStarted();
    h.engine[1]!.onEnded();
    h.player.turnedOn(A);
    h.sync(A);
    assert.equal(h.spoken().length, 2);
  }
  // Arrived while listening, then Heby moved to the other surface: the same answer comes back as history and is still due.
  {
    const h = harness();
    h.sync(A, true, "listening");
    h.sync(null, true, "listening");
    h.sync({ ...A, live: false }, true, "listening");
    h.sync({ ...A, live: false }, true, "review");
    assert.deepEqual(h.spoken(), ["speak A tr"]);
  }
  // Closed while listening: nothing is on screen, so nothing is read.
  {
    const h = harness();
    h.sync(A, true, "listening");
    h.sync(null, true, "review");
    assert.deepEqual(h.spoken(), []);
  }
  // Which turn is offered, from the turns the screen shows.
  {
    const response = { body: ["new"], evidence: [], limitations: [], origin: "deterministic" } as never;
    const message = (id: string, role: string, content: string) => ({ id, role, content, origin: null, transport: null });
    const saved = [message("1", "user", "q"), message("2", "heby", " new ")] as never;
    assert.equal(spokenAnswerOf(buildTurns([], null)), null);
    assert.deepEqual(spokenAnswerOf(buildTurns(saved, null)), { id: "2", text: "new", live: false }, "reopened");
    assert.deepEqual(spokenAnswerOf(buildTurns(saved, { userText: "q", response, durable: true })), { id: "2", text: "new", live: true });
    const unsaved = spokenAnswerOf(buildTurns(saved, { userText: "q", response, durable: false }));
    assert.ok(unsaved?.live && unsaved.id !== "2" && unsaved.id.endsWith("new"), "an unsaved answer has its own id");

    // Saved, but the conversation could not be read back: the new answer is offered, never the previous one.
    const next = { userText: "q2", response: { ...(response as object), body: ["newer"] } as never, durable: true };
    const thread = withLatestExchange(saved, next);
    const turns = buildTurns(thread, next);
    assert.deepEqual(turns.map((turn) => turn.content), ["q", " new ", "q2", "newer"]);
    assert.deepEqual(spokenAnswerOf(turns), { id: turns[3]!.key, text: "newer", live: true });
    assert.equal(turns[1]!.historical, true, "the previous answer keeps its own record");
    assert.notEqual(withLatestExchange(saved, next)[3]!.id, thread[3]!.id, "each exchange has its own id");
  }

  // The warning says the answer is still readable and how to try again.
  assert.match(hebyVoiceFailureText("synthesis-failed"), /unchanged above.*off and on/i);

  console.log("voice-v1 spoken answers passed");
}

void main();
