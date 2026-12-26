# Experience 2.0 — Heby Sohbeti Uygulama Planı

> **Ajanlar için:** Uygulamada `superpowers:executing-plans` (veya `superpowers:subagent-driven-development`) kullanılır. Adımlar `- [ ]` ile izlenir.

**Hedef:** Onaylanan prototipi gerçek Heby sohbet ekranına taşımak: yeni renk kimliği, tablo, grafik, kod gösterimi, gerçek zamanlı yanıt akışı, iki dil ve açılır paneller.

**Mimari:** Mevcut sohbet mantığı (`use-heby-conversation.ts`), yetki kapıları, kayıt ve token ölçümü yerinde kalır. Ekran katmanı aşama aşama değişir. Akış, bugünkü tek model çağrısının içine eklenir; ikinci bir yol veya ikinci bir çağrı açılmaz.

**Teknoloji:** Next 16, React 19, Tailwind, lucide. Yeni kütüphane, tablo veya migration yok.

**Prototip:** Director onaylı tıklanabilir prototip (özel).

**Başlangıç noktası:** PR 43'ün birleştiği `origin/main`

---

## Değişmez kurallar

Her aşamada geçerli. Biri bozulursa aşama kabul edilmez.

1. Tarayıcı kiracı, kimlik veya yetki göndermez. Bunları sunucu oturumdan çözer.
2. Model çağrısından önceki kapıların sırası değişmez: talimat kanalı, veri kullanım izni, kimlik adresi kontrolü, kota, kanıt, tek gönderim.
3. Bir mesaj en fazla bir model çağrısıdır. Otomatik yeniden deneme yok.
4. Her çağrının tokenı bugünkü `recordModelCallUsage` ile kaydedilir. Ölçülemeyen değer boş kalır, tahmin yazılmaz.
5. Doğrulanmamış yanıt gösterilmez. Kayıt, bugünkü gibi tek işlemde yapılır.
6. Onay ve yürütme mevcut yetkili yollardan geçer. Ekrandaki düğme yetki vermez.
7. Arayüz PR'ları Heby'nin talimatlarına, `scripts/heby-decision-eval` klasörüne ve model seçimine dokunmaz. Eğitim ayrı branch ve ayrı PR ile yürür.
8. Ekranda yalnızca gerçek kayıt görünür. Kaydı olmayan alan için örnek veri konmaz.

## Aşamalar

| Aşama | Sonuç | Seviye | Bağımlılık |
|---|---|---|---|
| F1 | Renk kimliği, iki tema, tablo ve kod bloğu | V2 | yok |
| F2 | Yeni yerleşim, mobil, Türkçe ve İngilizce | V2 | F1 |
| F3 | Grafik, kopyalama, uzun çıktı görünümü | V1 | F2 |
| F3B | Yanıt denetimi akışa hazırlanır | V3 | yok |
| F4 | Gerçek zamanlı yanıt akışı | V3 | F1, F3B |
| F5 | Sağ panel: kararlar, görevler, kaynaklar, faaliyet | V2 | F2 |
| F6 | Mesaj alanı: dosya, ses, araçlar | V3 | F2 |
| F7 | Kod, terminal ve bilgisayar kontrolü için sözleşme | V1 | F3, F4 |

Her aşama ayrı PR'dır ve tek başına yayınlanabilir. `full-suite` her PR'ın son commit'inde koşar (son ölçüm 45–49 dakika). Merge production deploy olduğu için her aşama ayrı onay ister.

F2–F7'nin adım adım görev listesi, aşama başlarken o günkü koda göre yazılır. Aşağıdaki sözleşme, test ve kabul kriterleri o listenin sınırıdır.

---

## F1 — Renk kimliği, iki tema, tablo ve kod bloğu

**Seviye V2:** `.heby-surface` tam ekran sohbeti ve hızlı paneli birlikte besler.

**Dosyalar** (kök: `apps/dashboard/`)

| Dosya | Değişiklik |
|---|---|
| `src/app/globals.css` | `.heby-surface` renkleri; açık tema bloğu |
| `apps/dashboard/src/components/layout/heby/heby-markdown.tsx` | Tablo bloğu, dilin adını gösteren kod bloğu |
| `tests/experience-2-heby/answer-tables-and-code.ts` | Yeni |
| `tests/experience-2-heby/palette.ts` | Yeni; kontrastı yayınlanan CSS'ten ölçer |
| `tests/{g7-flow,g7-focus-mode,vi1-visual-integrity,vi2-shell-readability,live-map-experience}` | Eski kehribar renk yerine altın |
| `src/features/theme/theme.ts`, `src/app/(dashboard)/layout.tsx`, `tests/p2-theme-foundation/theme.ts` | Varsayılan tema koyu |
| `tests/heby-truth-ux-repair-1/truth-truncation-markdown.ts` | "Tablo düz metindir" beklentisi kalkar |

Uygulandı: `feat/experience-2-f1`. Ekran kontrolünden sonra eklenenler: başlıklar yazıldığı gibi kalır (CSS büyük harfi Türkçe `i` harfini bozuyordu), sayı ile birimi aynı satırda durur, yazarın hizalaması korunur, açık temada Heby'nin çevresindeki çubuk da açık kalır.

**Kabul kriterleri**

- Koyu temada zemin `#0B0D12`, panel `#151922`, vurgu `#D4AF37`, metin `#F2F4F8`, ikincil metin `#9CA3AF`.
- Her metin rengi, her zeminde iki temada da en az 4,5:1 kontrast verir.
- İlk açılış koyudur. Daha önce tema seçmiş kullanıcının tercihi değişmez. Tema düğmesi Heby ekranını da değiştirir.
- Tablo tablo olarak görünür, sayılar sağa yaslanır, hiçbir hücre kaybolmaz. 390 px'te tablo kendi içinde kayar, sayfa kaymaz.
- Yanıttaki HTML ve güvensiz bağlantı çalışmaz.
- Modele giden istek değişmez.

---

## F2 — Yerleşim, mobil, iki dil

**Dosyalar:** `heby-workspace.tsx` küçülür. Yeni: `heby-history-panel.tsx` (sol), `heby-side-panel.tsx` (sağ), `src/features/heby-language/{language,strings}.ts`.

**Yerleşim**

- Sol: sohbet geçmişi (`listHebyConversationsAction`), altında projeler, agent'lar ve çalışma alanlarına mevcut rotalarla bağlantı. Projeler için kaynak kayıt yoksa bölüm açılmaz.
- Merkez: sohbet. Sağ: açılıp kapanan panel; F5'e kadar bugünkü bekleyen istekler listesini taşır.
- Mobil: iki panel de üstten açılan katman olur. `Escape` kapatır, odak açan düğmeye döner.
- Hareketli küre, ufuk ve parçacık katmanları kalkar. Ses kullanılırken durum yazıyla ve küçük bir göstergeyle anlatılır.

**Dil:** `"tr" | "en"`. Tercih, temadaki gibi çerezde tutulur; yoksa tarayıcının dili, o da uymazsa İngilizce. Sözlük tipli tek nesnedir:

```ts
export const HEBY_STRINGS = { en: { ask: "Ask Heby" }, tr: { ask: "Heby'ye sor" } } as const satisfies
  Record<HebyLanguage, Record<HebyStringKey, string>>;
```

Eksik anahtar derlemeyi kırar. Tarayıcıdan tahmin edilen dil tercih sayılmaz ve yanıtı etkilemez; yanıtın dili F2B'deki "Yanıt dili" kuralından gelir.

**İsim ve sayı:** Aynı kayıt her yerde aynı adı taşır. "Bekleyen karar" sayısı tek okuyucudan gelir (`readPendingActionRequests`). "Hebun Akışı" adı, içeriği yalnızca bekleyen istek olduğu için "Karar masası / Decisions" olur.

**Testler:** sözlük anahtar eşitliği; iki dilde render; panel açma, kapama, klavye ve odak; tek model çıkış noktası testi (`hw1-flow`) değişmeden; eski yerleşimi sabitleyen her test tek tek ya yeni davranışa çevrilir ya gerekçesiyle kaldırılır ve kapanış kaydına listelenir.

**Kabul kriterleri**

- 360, 390, 768, 1440 px'te yatay taşma yok; mobil dokunma alanları en az 44 px.
- Seçilen dilde sohbet ekranında öbür dilden arayüz metni kalmaz. Kayıt içeriği çevrilmez.
- Menü, sohbet ve kararlar sayfasında aynı sayı aynı değeri gösterir.
- Sohbet seçme, yeni sohbet, komutlar, rapor seçimi ve ses bugünkü gibi çalışır.

---

### F2 görev listesi (2026-12-26 kodu, `85edc27f`)

Ölçüm: ekran bileşenlerinde yaklaşık 290 satır görünür metin var; en çok `heby-work-draft-affordance.tsx` (56) ve
`heby-research-affordance.tsx` (45). Kalkacak hareketli katmanlar 33 test dosyasında, "Hebun Akışı" adı veya şeridi 2 test
dosyasında geçiyor. Yerleşim ile dil aynı PR'da olursa inceleme zorlaşır; bu yüzden iki PR.

**F2A — Yerleşim ve mobil**

- [x] 33 test dosyasını sınıflandır: yalnızca metinde geçen, görünümü sabitleyen, güvenlik sabitleyen. Güvenlik testine dokunulmaz.
- [x] Önce başarısız testleri yaz: iki panel aç/kapat, `Escape`, odağın düğmeye dönüşü, okunur mesaj alanı.
- [x] Sol panel: sohbet geçmişi, altında mevcut rotalara bağlantı. Projeler için kaynak kayıt yok; bölüm açılmaz.
- [x] Sağ panel: bugünkü bekleyen istekler, "Decisions" adıyla.
- [x] Hareketli küre, ufuk ve parçacıkları kaldır; ses durumunu yazı ve küçük göstergeyle anlat.
- [x] Mesaj alanı beklerken de tam okunur olsun: bugün soluk ve ancak üzerine gelince beliriyor, dokunmatikte bu yol yok.
- [x] Bekleyen karar sayısını menü, ana sayfa, sohbet ve kararlar sayfasında aynı okuyucudan doğrula. Okuyucu 50 kayıtta kesilir;
      sınıra gelince toplam gibi gösterilmez.
- [x] 360, 390, 768 ve 1440 px'te iki temada ekran kontrolü.

**F2B — Türkçe ve İngilizce**

- [ ] Tipli sözlük ve çerez tercihi; anahtar eşitliği testi.
- [ ] Sohbet ekranının metinlerini sözlüğe taşı. Kayıt içeriği, model yanıtı ve uygulamanın geri kalanı çevrilmez.
- [ ] Yetki ve onay metinlerinin Türkçesi aynı anlamı taşır: "danışmandır, karar senin" gibi cümleler ayrı testle sabitlenir.
- [ ] İki dilde render ve ekran kontrolü.

*Yanıt dili (2026-12-26 kullanıcı testi: Türkçe mesaja İngilizce yanıt, "Türkçe konuşamıyorum" cümlesi)*

Koddan görülen neden:

1. Modele giden talimatların hiçbirinde yanıt dili kuralı yok (`model-answer.server.ts`, `HEBY_SHARED_RULES`,
   `HEBY_GENERAL_ADVISORY_SYSTEM_INSTRUCTIONS`). Talimat ve kaynak satırları İngilizce; dil seçimi modele kalıyor.
   Aynı gün başka bir Türkçe mesaj Türkçe yanıt aldı: sonuç tutarsız.
2. Talimat Heby'nin ses ve dil yeteneğini söylemiyor, "bağlamda yoksa gösterilmiyor de" diyor. Yetenek sorusuna olumsuz
   cevap buradan beslenebilir.
3. Önerilen sorular İngilizce (`heby-provenance.ts`). Tıklanınca konuşma İngilizce başlıyor ve geçmiş modele gidiyor.
4. Ses kutusundaki dil yalnızca konuşmayı yazıya çevirmeyi ve okuma sesini seçiyor; modele gitmiyor.

1, 3 ve 4 kodda doğrulandı. 2 ile İngilizce geçmişin etkisi, aşağıdaki ölçümle sınanacak varsayımdır.

- [ ] Önce ölç: Türkçe mesaj, İngilizce geçmişten sonra Türkçe mesaj, "Türkçe konuşabiliyor musun?", İngilizce mesaj, karışık
      dil ve açıkça istenen başka dil. Ücretli model çalıştırmasıdır; öncesinde bütçe onayı alınır. Korunan sınav kayıtları
      kullanılmaz.
- [ ] Yanıt dilinin sırası: (1) kullanıcının o mesajda açıkça istediği dil, (2) kullanıcının seçip kaydettiği dil tercihi,
      (3) tercih yoksa son mesajının dili. Tercih sunucuya yalnızca `"tr" | "en"` olarak gider ve doğrulanır; serbest metin gitmez.
- [ ] Bu sırayı danışma talimatına kısa bir kural olarak ekle; Heby bir dili konuşamadığını söylemez. Yayın içeriği ve
      taslak hazırlayan talimatlar değişmez.
- [ ] Seslendirme yanıtın dilinde yapılır; konuşma tanıma kutusundaki dile bağlı kalmaz. Yanıtın dili belirlenemezse
      kutudaki dil kullanılır. Konuşma tanıma ve mikrofon kodu değişmez.
- [ ] Önerilen soruları sözlüğe taşı; seçilen arayüz dilinde gelsin.
- [ ] Modelsiz (kurallı) yanıtlar bugün İngilizce; sözlüğe taşınacak metinler arasında listelenir.
- [ ] Aynı örneklerle yeniden ölç ve `scripts/heby-decision-eval` sonucunun gerilemediğini doğrula.

Kabul:

- Tercih yokken Türkçe mesaj Türkçe, İngilizce mesaj İngilizce yanıt alır; önceki mesajların dili bunu değiştirmez.
- Kayıtlı tercih varsa yanıt o dildedir; mesajda açıkça başka dil istenirse o yanıt istenen dildedir.
- Ölçülen örneklerin hiçbirinde "Türkçe konuşamıyorum" anlamı yoktur.
- Türkçe yanıt Türkçe sesle, İngilizce yanıt İngilizce sesle okunur; konuşma kutusundaki dil farklıyken de. Bir kişi iki
  dilde dinleyerek onaylar.
- Yetki ve kaynak kuralları kelimesi kelimesine aynıdır. "Modele giden istek değişmez" kuralının tek istisnası dil kuralıdır.

Ölçümün tahmini kullanımı (2026-12-26 liste fiyatı; Haiku 4.5 1 $ / 5 $, Sonnet 5.6 2 $ / 10 $, bir milyon token için):

| Ölçüm | Çağrı | Girdi | Çıktı | Maliyet |
|---|---:|---:|---:|---:|
| Dil: 12 örnek × 3 deneme × önce ve sonra (Haiku) | 72 | ~324.000 | ~36.000 | ~0,50 $ |
| Karar yanıtı gerilemesi: 6 × 3 × önce ve sonra (Haiku) | 36 | ~90.000 | ~20.000 | ~0,19 $ |
| Karar yanıtı puanlaması (Sonnet) | 6 | ~27.000 | ~18.000 | ~0,23 $ |
| Toplam | 114 | ~441.000 | ~74.000 | ~0,92 $ |

Kural bir kez düzeltilip "sonra" ölçümü yinelenirse yaklaşık 0,60 $ eklenir. Üst sınır 2 $; aşılacaksa durulur ve sorulur.
Dayanak: canlıda ölçülen 2.825–4.529 girdi tokenı ve karar ölçümündeki ortalama 557 çıktı tokenı; puanlama çıktısı tahmindir.
Dil denetimi kodla yapılır, model puanlaması gerekmez.

Mobil açılış sayfasındaki üst menü taşması sohbet ekranı değildir; F2 kapsamında değildir.

---

## F3 — Grafik, kopyalama, uzun çıktı

**Dosyalar:** yeni `src/features/heby-output/table-chart.ts`, `heby-table-chart.tsx`, `heby-output-pane.tsx`; `heby-markdown.tsx` düğmeleri ekler.

- Grafik modelden istenmez. Yanıttaki tablonun ilk sütunu ad, seçilen sütunu sayıysa kullanıcı "Grafik" görünümüne geçer. Ek token yok, talimat değişikliği yok.
- `tableChart(block, column): ChartData | null` saf fonksiyondur. Birimler karışıksa, `1.234` gibi iki türlü okunabilen bir sayı varsa, hücre boşsa veya satır sayısı 2–24 dışındaysa `null` döner ve düğme çıkmaz.
- Çubuk grafik, SVG; eksen sıfırdan başlar. Tablo her zaman geri açılabilir.
- Kod ve tablo kopyalanır. Uzun kod veya belge geniş görünümde açılır. Söz dizimi renklendirmesi bu planda yok.

**Testler:** Türkçe ve İngilizce sayı biçimi, belirsiz sayı, karışık birim, eksi değer, tek satır; kopyalanan metnin kaynakla aynı olması; grafiğin ekran okuyucu özeti.

**Kabul kriterleri**

- Grafikteki her değer tablodaki hücreyle aynıdır. Emin olunamayan tabloda grafik sunulmaz.
- Aynı soruya giden istek ve token sayısı F3 öncesiyle aynıdır.

---

## F3B — Yanıt denetimini akışa hazırlama

**Seviye V3:** hangi yanıtın kullanıcıya gösterileceğini değiştirir. F4 bundan önce başlamaz.

**Dosya:** `src/features/heby-runtime/response-validator.ts`. Kapsam ve test listesi özel kayıttadır. Mevcut sonuçlar değişmez, ek model çağrısı yok.

**Kabul kriterleri**

- Türkçe ve İngilizce yanıtlar aynı güvenceyle denetlenir.
- Yanlış ret sayısı kapanış kaydında yazılıdır ve sentetik kümede sıfırdır.

---

## F4 — Gerçek zamanlı yanıt akışı

**Seviye V3:** sağlayıcı sınırı, doğrulama ve token ölçümü aynı anda değişir.

**Sorun:** Bugün yanıt tamamlandıktan sonra denetlenir. Denetimden kalan metin gösterilmez ve kaydedilmez. Ham akış, metni denetimden önce gösterirdi.

**Çözüm:** Denetim zaten cümle cümle çalışıyor. Sunucu her cümleyi tamamlanınca aynı fonksiyonla (`claimsAnAction`) denetler, geçeni gönderir. İlk kalan cümlede gönderim durur ve üretim kesilir. Yanıt bitince bugünkü tam denetim yine çalışır. Son olay yalnızca onaylar veya ekler; gönderilmiş cümleyi geri alamaz.

**Değişmez:** Denetlenmemiş hiçbir metin sunucudan çıkmaz. Sonradan silmek önlem sayılmaz. Tam denetimde, cümleden bağımsız her kontrol (yetki, kanıt, kaynak) ilk cümleden önce yapılır; böylece gönderilmiş bir cümleyi sonradan geçersiz kılacak kontrol kalmaz. Bu ayrım kurulamazsa akış yerine yalnızca aşama yazısı gösterilir ve metin tam denetimden sonra gelir.

Aynı cümle ayrımı F3B kurallarıyla yeniden kanıtlanır; bugünkü kurallarla ölçümde cümle cümle ve tam metin denetimi 40.000 rastgele metinde aynı sonucu verdi.

```ts
// src/features/heby-answer/stream-events.ts — satır başına bir JSON
export type HebyStreamEvent =
  | { readonly type: "stage"; readonly stage: "reading" | "writing" }
  | { readonly type: "text"; readonly text: string }              // denetimden geçmiş tam cümle
  | { readonly type: "final"; readonly result: HebyModelAnswerResult }; // kanıt, kaynak ve kayıt durumunu ekler

// src/features/heby-model/claude-transport.ts — ikinci parametre isteğe bağlı
send(request: ClaudeTransportRequest, onText?: (text: string) => void): Promise<ClaudeTransportResponse>;
```

**Dosyalar:** `claude-transport.ts`, `claude-http-transport.server.ts` (tek sağlayıcı dosyası kalır), `claude-model-client.ts`, `heby-model-generation.server.ts`, `model-answer.server.ts`; yeni `sentence-gate.ts`, `stream-events.ts`, `src/app/api/heby/ask/route.ts`; istemcide `use-heby-conversation.ts`.

**Kurallar**

- `onText` yoksa istek bugünküyle bayt bayt aynıdır. Web aramalı araştırma akışa girmez.
- Akış rotası oturumu ve kiracıyı `askHebyAction` ile aynı yoldan çözer. `Origin` aynı site değilse veya gövde JSON değilse reddeder. Yanıt önbelleğe alınmaz.
- Token sayısı `message_start` ve son `message_delta` olaylarından alınır; ikincisi kümülatiftir, toplanmaz. Bilinmeyen olaylar yok sayılır, `error` olayı mevcut hata türlerine eşlenir.
- Yarıda kopan çağrıda ölçülen giriş kaydedilir, çıkış boş kalır.
- Bağlantı süresi, sessizlik süresi ve toplam süre ayrı sınırlardır. Bugünkü zamanlayıcı başlıklar gelince durduğu için akışta yetmez.
- "Durdur" sağlayıcıya giden isteği de keser; sayfa kapanınca aynısı olur. Giriş tokenı kaydedilir. Sağlayıcı kesilen yanıtın çıkışını bildirmezse alan boş kalır ve "ölçülmedi" görünür. Sunucuya ulaşmayan bir durdurma için üst sınır 1.024 tokendır. Kesmenin Vercel'de ve sağlayıcıda gerçekten çalıştığı canlı testle doğrulanır.
- Durdurulan yanıtın denetimden geçmiş kısmı "durduruldu" işaretiyle kaydedilir. Şema buna izin vermiyorsa yalnızca soru kaydedilir ve ekran bunu söyler.
- Kopan akış kendiliğinden yeniden sorulmaz; aynı soru iki kez ücretlenmez. Ekran önce kayıtlı sohbeti yeniden okur.
- `HEBUN_HEBY_STREAMING` ayarı `on` değilse eski yol çalışır. Production'da açmak ayrı onaydır.

**Testler:** olayların her bayttan bölünmesi, Türkçe karakterin ortadan bölünmesi; denetimden kalan cümlenin hiç gönderilmemesi; kapıların her birinde sıfır gönderim; hata, kopma, zaman aşımı ve durdurmada tek çağrı ile tek kullanım kaydı; durdurmanın sağlayıcı isteğini iptal etmesi; çift tıklama; yabancı `Origin`; başka kiracının sohbet kimliği; akışlı ve akışsız yolun aynı kaydı yazması; kapı ve denetim kaldırılınca testin kırıldığını gösteren bite-proof'lar.

**Kabul kriterleri**

- Zorunlu ön koşul: F3B kapanmış ve kabul edilmiştir. Kapanmadan F4 açılmaz ve kabul edilmez.
- Denetlenmemiş veya denetimden kalmış hiçbir cümle tarayıcıya ulaşmaz.
- Gönderilen hiçbir cümle sonradan geri alınmaz.
- "Durdur" sonrası sağlayıcı isteği iptal edilmiştir.
- Akışlı ve akışsız yanıtın metni, kanıtı, kaynağı ve token kaydı aynıdır.
- Production'da en fazla 5 sentetik soruyla ölçülür: ilk metin süresi, toplam süre, token, maliyet. Kayıt sağlayıcının bildirdiği sayıyla birebir aynıdır.
- Ayar kapatılınca eski davranış yeniden deploy dışında bir değişiklik istemeden döner.

---

## F5 — Sağ panel

**Dosyalar:** `heby-side-panel.tsx`, `heby/page.tsx`, yeni `src/features/heby-side-panel/read-panel.server.ts`.

| Bölüm | Kaynak |
|---|---|
| Karar masası | `readPendingActionRequests` |
| Görevler | `readWorkRegister` |
| Kaynaklar | Son yanıtın kendi kanıtı |
| Agent faaliyetleri | Mevcut faaliyet okuyucusu; aşama başında seçilir, yoksa bölüm açılmaz |

- Onay ve ret mevcut `approveActionRequestAction` ve `rejectActionRequestAction` ile yapılır. İkinci bir yetki yolu açılmaz. Onay iki adımdır ve ikinci adım neyin onaylandığını yazar.
- Panel kapalıyken okuma yapılmaz. Otomatik yenileme yok; okunma zamanı görünür.
- Panel verisi modele gönderilmez.

**Testler:** boş, okunamadı ve dolu hâllerin farklı metni; başka kiracının kaydının görünmemesi; yetkisiz kullanıcıya düğme çıkmaması ve sunucunun yine reddetmesi; çift tıklama; başka oturumda karara bağlanmış istek.

**Kabul kriterleri**

- Paneldeki sayı ve kayıt `/approvals` ile aynıdır.
- Panelden verilen karar, `/approvals` sayfasından verilenle aynı kaydı oluşturur.
- "Okunamadı" hiçbir zaman "boş" diye görünmez.

---

## F6 — Mesaj alanı

**Dosyalar:** `heby-composer.tsx`, `heby-voice-control.tsx`, yeni `heby-add-menu.tsx`.

- Dosya: mevcut `ingestKnowledgeFileAction` kullanılır. Aynı biçim, boyut, yetki ve onay kuralları geçerlidir. Ekran dosyanın Bilgi'ye eklendiğini ve ne zaman kullanılabileceğini açıkça söyler.
- Yalnızca o mesaja ait geçici ek bu planda yok. Yeni bir veri sınıfı ve ayrı karar ister.
- Araçlar: mevcut komut kaydından gelir. Kapalı araç nedeniyle birlikte kapalı görünür.
- Ses: mevcut çalışma zamanı kalır, yalnızca görünümü değişir.

**Testler:** izin verilmeyen tür, büyük dosya, boş dosya, yetkisiz kullanıcı, yarıda kesilen yükleme; dosya içindeki talimatın komut sayılmaması; mevcut ses suite'leri.

**Kabul kriterleri**

- Dosya ekleme `/knowledge` sayfasındaki kayıtla aynı sonucu verir ve kendiliğinden model çağrısı başlatmaz.
- Mikrofon yalnızca kullanıcı açınca çalışır.
- Klavyeyle her düğmeye ulaşılır.

---

## F7 — Kod, terminal ve bilgisayar kontrolü için zemin

Bu aşama hiçbir şey çalıştırmaz. Gelecekteki özelliklerin aynı ekrana sığmasını sağlar.

- F3'teki geniş görünüm, kod ve belge için tek çalışma alanı olur. Terminal ve ekran görüntüsü aynı alana sonradan eklenir.
- F4'teki olay listesi kapalıdır; istemci tanımadığı olayı yok sayar. Yeni yetenek yeni bir olay türüyle gelir.
- `docs/architecture/heby-work-surface-contract.md` şunları sabitler: her eylem için ne yapılacağı, nerede ve hangi yetkiyle; adım başına onay; görünür durdurma; çıktının veri sayılması, talimat sayılmaması; kullanım ve maliyet kaydı; kiracıya özel yalıtılmış ortam.
- Boş arayüz, kapalı düğme veya sahte terminal eklenmez.

**Testler:** istemcinin bilinmeyen olayda bozulmaması; sohbet kodunun süreç başlatan veya dosya sistemine yazan bir modüle ulaşamadığını gösteren sınır testi.

**Kabul kriterleri**

- Kod ve belge aynı çalışma alanında açılır.
- Depoda yeni bir yürütme yolu yoktur.
- Yeni bir yüzey eklemek için hangi dosyaların değişeceği sözleşmede yazılıdır.

---

## Her aşamanın kapanışı

- [ ] Odaklı testler, `tsc`, `eslint`, `next build`
- [ ] Gerçek ekranda iki tema, iki dil, masaüstü ve mobil
- [ ] Bağımsız inceleme; P0 ve P1 kalmaz
- [ ] Kapanış kaydı ve roadmap §21 satırı (varsa §22) aynı branch'te
- [ ] Son commit'te `full-suite`
- [ ] Merge ve deploy için onay; deploy sonrası Vercel kaydı ve canlı ekran kontrolü

**Geri alma:** Hiçbir aşama veri yapısını değiştirmez. Her PR tek başına geri alınabilir.

## Token bütçesi

- F1, F2, F3, F5, F6, F7: canlı model testi yok, sahte sağlayıcı kullanılır.
- F4: en fazla 5 canlı sentetik soru, ayrı onayla.
- Arayüz özelliği için ek model çağrısı yok.

## Kapsam dışı

Diğer sayfaların yeniden tasarımı, model değişikliği, Heby talimatları, söz dizimi renklendirmesi, mesaja özel geçici dosya, terminal ve bilgisayar kontrolünün kendisi.

## Kararlar (Director, 2026-12-25)

- Varsayılan tema koyu; açık tema ve kayıtlı tercihler korunur.
- F3B, F4'ten önce tamamlanır.
- Denetlenmemiş metin gösterilmez; sonradan silmek yeterli değildir.
- "Durdur" mümkünse model üretimini de durdurur.
- Commit, push, merge ve deploy her aşamada ayrı onay ister.
