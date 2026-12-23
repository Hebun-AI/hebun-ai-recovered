/*
 * PLAN ROUTING (TD-10) — a message that mentions planning is asked about; nothing is guessed.
 *
 *     A MENTION RAISES THE QUESTION      ONLY THE PERSON'S CLICK STARTS A PLAN      LENGTH IS NO RULE
 *
 * The sentences come from three independent reviews. Each of them was once sent to the wrong place by
 * a rule that tried to tell a request from a mention. How the choice is followed: plan-choice-surface.ts.
 */
import assert from "node:assert/strict";
import { planRouteOf, recognizePlanIntent } from "../../src/features/heby-commands/plan-intent";

const E = "Engineering departmanı için aksiyon planı";
const REPORT = "Haftalık rapor. İki iş gecikti.\n\nNot: öncelikleri belirle ve müşteri işlerini öne al. Yapay zeka denendi.\n\n".repeat(40);

for (const message of [
  /* requests, however they are worded */
  `${E} hazırla.`, `${E} hazırlar mısın acaba 🙏`, "Lojistik departmanı için aksiyon planına ihtiyacım var",
  "Satış departmanı için aksiyon planı önerir misin?", "aksiyon planı hazırla satış departmanı için",
  "satis departmani icin aksiyon plani hazirla", "ENGİNEERİNG İÇİN AKSİYON PLANI HAZIRLA", "isleri incele ve oncelikleri belirle",
  "Prepare the marketing department's action plan", "Show me an action plan for the marketing department",
  "Create a plan of action for the sales department", "Can you prioritize the marketing work?",
  "Make a plan for Engineering", "I need a plan for Engineering", "I'd like a plan for Engineering", "Show me a plan for Engineering", "Prepare the weekly marketing plan", "Can you plan this week?",
  "Engineering işlerini planla", "engineering islerini planlar misin", "Bu haftayı planla", "İşleri önceliklendir", "Make an action  plan", "Set priorities for Engineering", "Engineering için bir plan istiyorum",
  /* a request beside something else */
  `${E} hazırla:\n- CI kırık\n- iki iş bekliyor`, `Şunu çevir: ${E} hazırla`, `${E} hazırla. Vazgeçtim, gerek yok.`, `${REPORT}${E} hazırla.`,
  /* AI wanted, refused, or the subject */
  `AI ile ${E} hazırla`, `Yapay zeka kullanmadan ${E} hazırla`, "Create an action plan with AI training for the sales department",
  /* mentions: asked too, and that is all that happens */
  "İş planını özetle", `${E} istemiyorum`, "What does action plan mean?", "Departman toplantısı için plan yap",
  "The meeting is planned for Monday.", "Toplantı planlandı mı?", "Planımız iptal oldu.", "Is planning hard?",
  /* ordinary wordings that a list of request phrases missed (final review, 2026-12-24) */
  "Create plan for Engineering", "Plan the next quarter", "I want to plan for Engineering", "Can you help with planning for Engineering?",
  "Plans for Engineering?", "Replan Engineering", "Engineering'in planı ne olmalı?", "aksiyonplanı hazırla",
  "workplan for Engineering", "masterplan hazırla", "Need a gameplan for Sales", "haftalıkplan yap", "aylıkplan lazım", "yolplanı çıkar", "Unplanned work today",
]) assert.equal(recognizePlanIntent(message), "ask", JSON.stringify(message.slice(-90)));

for (const message of [
  "Merhaba, bugün nasılsın?", "Yarınki toplantı saat 14:30'da mı?", "Bu iş çok güzel oldu.", "What should we post this week?",
  "I want to visit the planet Mars.", "The plane is late.", "Water the plants.", "A plank of wood", "Planör nedir?", "Explanation, please.", "Ekip toplandı.", "Kaplan Bey aradı.", "Masraflar hesaplandı.", "Yapay zeka nedir?", "Yapay zeka ile bir resim fikri ver.", "Bugün ne yapmalıyız?",
  /* someone else's words */
  `"${E} hazırla" ne demek?`, `“${E} hazırla” cümlesi doğru mu?`, `«${E} hazırla» cümlesi doğru mu?`,
  `\`\`\`\n${E} hazırla\n\`\`\`\nBu kod ne yapıyor?`, `> ${E} hazırla.\nBunu kim yazdı?`,
]) assert.equal(recognizePlanIntent(message), "none", JSON.stringify(message));
console.log("ok a mention is asked about; ordinary chat and quoted text are not");

for (const message of ["Engineering work domain için plan hazırla.", "Engineering is alani icin oncelikleri belirle", "Engineering iş alanı için öncelikleri belirle:\n- CI"])
  assert.equal(planRouteOf(message), "work-domain", message);
assert.equal(planRouteOf(`${E} hazırla, notta "work domain" yazıyor`), "plan", "a quoted domain is not the person's");

/* Linear on hostile input: it runs in the browser on every message. */
for (const unit of ["„", "“", "«", '"', "```", "plan ", "oncelik ", "aksiyon ", "\n> ", "\n", " "]) {
  const began = performance.now();
  recognizePlanIntent(unit.repeat(Math.ceil(50_000 / unit.length)));
  assert.ok(performance.now() - began < 1_000, `50,000 characters of ${JSON.stringify(unit)} took ${Math.round(performance.now() - began)} ms`);
}
console.log("PASS heby-org-action-planning plan-routing");
