# Codex'siz geliştirme ve bağımsız Claude denetimi

Son güncelleme: 2026-12-31 · Branch'ler: `docs/codexsiz-denetim` (kurallar), `feat/bridge-codexsiz` (Engineering Bridge)

## Durum
Yerelde uygulandı. Push, PR, merge ve ASUS kurulumu yok; her biri ayrı Director onayıdır. Kural `main`'e girene kadar yeni
worktree'ler eski `CLAUDE.md`'yi yükler.

## Kararlar (Director, 2026-12-31)
- Codex geliştirme, test, doğrulama ve yayın sürecinden çıktı; planlı incelemeler iptal.
- Denetimi ayrı bağlamlı Claude denetçileri ve deterministik testler yapar. Geliştiren ile denetleyen ayrıdır.
- Güvenlik ve kalite ölçütleri düşmez. Eski Codex raporları silinmez.
- Söz tasarımı Codex beklenmeden sürer.

## Yapılanlar
- Kural: `CLAUDE.md` "Bağımsız Denetim" ve "İş durumu dosyada durur"; `hebun-loop.md` adım 1, 4, 5; roadmap §20.6.
- Denetçiler: `.claude/agents/denetci-{kod,guvenlik,tasarim}.md`, yalnızca okuma araçları.
- Çağrı engeli: `.claude/settings.json` `codex` ile başlayan komutu ve `codex` skill'ini reddeder; çalışırken denenmedi. Bir betiğin içinden çağrıyı
  yakalayacağı kanıtlanmadı; asıl kural `CLAUDE.md`'dir.
- Kontrol: `apps/dashboard/tests/development-continuity/independent-audit.ts`, CI'da required `quick` adımı.
- Bridge: yeni işte Codex sahip veya inceleyici olamaz, `--as …/codex` geçersiz; eski kayıtlar okunur.
- Repo dışı: bekleyen Codex işleri iptal edildi, yerel bağlantı ve notlar güncellendi. Ayrıntı ve eski Codex raporları:
  `~/Developer/.hebun-backups/codex-kaldirma-20261231/` (repoya konmaz).

## Test ve denetim sonuçları
| Kontrol | Sonuç |
|---|---|
| `test_bridge.py` / `test_gate.py` / `test_sync.py` | 30 / 25 / 13 geçti |
| Bridge kuralı kaldırılmış iki kopya | ikisi de testte kırmızı |
| `REVIEWED.sha256` | bütün dosyalar eşleşiyor |
| `independent-audit.ts`, `closure-contract.ts`, `workflow-firewall.ts` | geçti |
| `tsc --noEmit`, değişen dosyalarda `eslint` | geçti (`tsc` ilk koşuda bellekten çöktü, daha yüksek sınırla geçti) |
| Tam suite, `npm run build` | koşmadı; uygulama kodu değişmedi, PR'da Director onayıyla |

| Denetim | Tur · commit | Sonuç |
|---|---|---|
| Güvenlik | 1 · commit yok | FAIL, 2 P1: kabulde Director onayı koşula bağlanmıştı; yeni kontrol CI'da yoktu. Düzeltildi |
| Kod | 1 · commit yok | FAIL, 1 P1: köprü sözleşmesinin Codex isteyen satırı bu branch'te yürürlükte kalıyordu. Düzeltildi |
| Tasarım standardı (Codex'in yapmadığı ikinci inceleme) | 1 · `4ca1530c` | FAIL, 3 P1 açık; standart belgesinde listeli |
| Kod | 2 · `35a5caf0`, `ffe14e64` | PASS, P0 0, P1 0 |
| Güvenlik | 2 · `35a5caf0`, `ffe14e64` | PASS, P0 0, P1 0 |
| Yalnız 2. tur P2 düzeltmeleri | 3 · commit yok | PASS, P0 0, P1 0 |

Raporların tamamı ve test çıktıları: `~/Developer/.hebun-backups/codex-kaldirma-20261231/claude-denetim/`.

Bu denetçiler ayrı bağlamda koştu, ama `denetci-*` tanımı henüz yüklü olmadığı için `Bash` araçları da vardı; salt okuma talimatla
sağlandı.

## Kalan işler
- Director: iki branch'in push'u ve PR'ı. Bridge değişikliği PR 38'in branch'i üzerine kuruludur, ondan önce birleşemez.
- V3 closure ve EB-ASUS-REVIEWER-ROLE-1 kapanışı PR 38'in teslimatıyla yazılır: ASUS aracı 2026-12-23'te kuruldu, EB-005'i
  `mac/claude-reviewer` inceledi. Yeni `bridge.py`'nin ASUS'a kurulması gerekmez; ret Mac'te, imzadan önce olur.
- Director: tasarım standardının üç P1'i. İkisi ürün kararıdır.
- P2, önceden var: `bridge.py` korunan yolu büyük-küçük harfe ve sondaki `/` işaretine duyarlı karşılaştırıyor; PR 38 ile düzeltilir.
- P2: `independent-audit.ts` ad denetimi tırnaklı `"name":` anahtarını görmez ve repoda kendi negatif örneği yok (elle denendi, reddetti).
- Push'tan önce `public-content-guard` yerelde koşar.
- Söz prototipi kendi oturumunda sürer; kaydı `docs/ilerleme/soz-prototip.md` olur.
- Üründeki `/director/providers/codex` benzetim ekranı süreçle ilgili değildir. `hebun-experience-2-pages.md` onu T1'de kapatır;
  tasarım onayından önce uygulama kodu değişmez.

## Nereden devam edilir
İki branch'i Git ile doğrula, "Kalan işler"in ilk maddesinden başla.
