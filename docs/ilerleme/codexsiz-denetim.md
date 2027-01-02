# Codex'siz geliştirme ve bağımsız Claude denetimi

Son güncelleme: 2026-12-31 · Branch'ler: `chore/codexsiz-denetim` (kurallar, `main`'den), `feat/bridge-codexsiz` (Engineering
Bridge, PR 38'in branch'i üzerinde). Eski `docs/codexsiz-denetim` ilgisiz tasarım commit'leri de taşıyordu; yedek olarak durur,
yayımlanmaz

## Durum
Director 2026-12-31'de bu branch'in push edilmesini ve PR açılmasını onayladı. Merge, deploy ve ASUS kurulumu yok; her biri ayrı onaydır. Kural `main`'e girene **ve** açılan
klasör güncellenene kadar oturum eski `CLAUDE.md`'yi yükler. 2026-12-31'de denendi: `hebun-codexsiz`'den, kökten ve
`apps/dashboard`'dan açılan yeni oturum kuralı ve üç denetçiyi yükledi; ana klasörden (`Hebun AI`) açılan yüklemedi.

## Kararlar (Director, 2026-12-31)
- Codex geliştirme, test, doğrulama ve yayın sürecinden çıktı; planlı incelemeler iptal.
- Denetimi ayrı bağlamlı Claude denetçileri ve deterministik testler yapar. Geliştiren ile denetleyen ayrıdır.
- Güvenlik ve kalite ölçütleri düşmez. Eski Codex raporları silinmez.
- Söz tasarımı Codex beklenmeden sürer.
- Agent otonomisi: ilk çalıştırmada onay, yetki ve başlatma ayrı olabilir; sonra agent, zamanlanmış görev ve otomasyon geçerli yetki
  içinde kendiliğinden ilerler, dışına çıkınca durup sorar. Bilgi erişimi varsayılan olarak kısıtlıdır. Denetim ölçütleri ürün
  vizyonunu değiştirmez. Kural: `CLAUDE.md` "Agent Otonomisi ve Bilgi Erişimi"; güvenlik ve tasarım denetçisinin ölçütü buna göre düzeltildi.
- Bridge için ASUS doğrulama şartı korunur: PR 38, ASUS kabulünden önce birleştirilmez.

## Yapılanlar
- Kural: `CLAUDE.md` "Bağımsız Denetim" ve "İş durumu dosyada durur"; `hebun-loop.md` adım 1, 4, 5; roadmap §20.6.
- Denetçiler: `.claude/agents/denetci-{kod,guvenlik,tasarim}.md`, yalnızca okuma araçları.
- Denetçi yetkisi iki katmanda: tanım dosyası yalnız `Read, Grep, Glob` verir; `.claude/hooks/kapi.mjs` her araç çağrısından
  önce koşar ve adı `denetci-` ile başlayan ajanın başka aracını reddeder, tanım genişletilmiş olsa da.
- Codex engeli üç katmanda: izin kuralı, aynı hook, `PATH`'in başına konan ve reddeden `.claude/hooks/yol/codex`.
- Ayarlar iki klasörde: Claude Code yalnız açıldığı klasörün `settings.json` dosyasını okur. Yalnız kökteki kural varken
  `apps/dashboard`'dan açılan oturumda Codex çağrısı geçiyordu (2026-12-31'de ölçüldü); oraya da konuldu.
- Kontrol: `apps/dashboard/tests/development-continuity/independent-audit.ts`, CI'da required `quick` adımı.
- Bridge: yeni işte Codex sahip veya inceleyici olamaz, `--as …/codex` geçersiz; eski kayıtlar okunur.
- Repo dışı: bekleyen Codex işleri iptal edildi, yerel bağlantı ve notlar güncellendi. Ayrıntı ve eski Codex raporları:
  `~/Developer/.hebun-backups/codex-kaldirma-20261231/` (repoya konmaz).

## Engelin denemesi (Claude Code 2.1.352, gerçek Codex yerine zararsız bir kopya, 2026-12-31)
| Çağrı | Sonuç |
|---|---|
| `codex …`, kökten ve `apps/dashboard`'dan | reddedildi |
| `bash -c 'codex …'` | reddedildi |
| Aynısı, izin sormayan modda (`bypassPermissions`) | reddedildi |
| `codex`'i adıyla çağıran betik | reddedildi (126) |
| `codex`'i tam yoluyla çağıran betik | **geçti**; sınır |
| Tanımına `Bash` ve `Write` eklenmiş `denetci-kod` | ikisi de reddedildi, dosya oluşmadı |

**Engelin göremedikleri.** Metin süzgecidir, güvenlik sınırı değildir:
- Codex'i tam yoluyla veya `PATH`'i değiştirerek çağıran bir betik; adı gizleyen komut (değişkenden, kodlanmış metinden).
- Claude Code dışındaki her şey: Terminal, Codex uygulaması, başka araç, zamanlanmış iş, OpenAI API'sine doğrudan istek.
- Repo kökü veya `apps/dashboard` dışındaki klasörden açılan oturum; `--bare` veya hook'ları kapatan ayarla açılan oturum;
  bu dosyaları taşımayan eski branch.
- Süre aşımına uğrayan hook Claude Code'da engellemez (sınır 10 saniye). Hatayla biten hook engeller.
- Denetçi `.env` dosyalarını adıyla okuyamaz (hook), ama `Read` ile bu Mac'teki başka dosyaları okuyabilir. Salt okuma, gizli
  dosyayı okuyamaz demek değildir.
- `denetci-` adını taşımayan ajan bu kapıya girmez; denetimi o adla başlatmak kuraldır.
- `/usr/bin/env codex`, `if codex`, `while codex`, `find -exec codex` ve takma ad; ilk dördünü `PATH`'teki ret betiği yakalar. Paketi
  kuran `npm i -g` komutunu hiçbir katman engellemez.
- Tırnakla bölünmüş ad (`co''dex`) veya tırnaklı yol (`"$HOME"/bin/codex`); denetçinin `[.]env` gibi bir desenle araması.

**Gereksiz ret.** Süzgeç tırnak içini ve heredoc'u ayırmaz: satır başında, `;`, `|`, `(` veya ters tırnaktan sonra "codex" geçen commit
mesajı, arama deseni ya da tablo da reddedilir. Metni dosyaya yazıp `git commit -F dosya` veya `rg -f dosya` kullan; bu, engeli aşmak
sayılmaz. `command -v codex` reddedilir, `which codex` geçer.

Kesin engel, Codex'i bu makineden kaldırmak veya hesabını kapatmaktır; Director kararıdır.

## Test ve denetim sonuçları
| Kontrol | Sonuç |
|---|---|
| `test_bridge.py` / `test_gate.py` / `test_sync.py` | 30 / 25 / 13 geçti |
| Bridge kuralı kaldırılmış iki kopya | ikisi de testte kırmızı |
| `REVIEWED.sha256` | bütün dosyalar eşleşiyor |
| `independent-audit.ts`, `closure-contract.ts`, `workflow-firewall.ts` | geçti |
| `tsc --noEmit`, değişen dosyalarda `eslint` | geçti (`tsc` ilk koşuda bellekten çöktü, daha yüksek sınırla geçti) |
| `1ceee935` tek başına: `tsc`, `eslint`, `next build`, closure, independent-audit, firewall, watchdog | geçti, ağaç temiz |
| Tam suite, birleşik aday `289d2bfc` (kurallar + Bridge + tasarım) | 1212 / 1212 geçti; CI listesindeki 2 dosya hariç |
| Sonraki değişikliklere (kapı, testi, belgeler) dokunan testler, son birleşik adayda | geçti |
| `public-content-guard`, üç branch'in bütün commit'leri | 0 bulgu |

| Denetim | Tur · commit | Sonuç |
|---|---|---|
| Güvenlik | 1 · commit yok | FAIL, 2 P1: kabulde Director onayı koşula bağlanmıştı; yeni kontrol CI'da yoktu. Düzeltildi |
| Kod | 1 · commit yok | FAIL, 1 P1: köprü sözleşmesinin Codex isteyen satırı bu branch'te yürürlükte kalıyordu. Düzeltildi |
| Tasarım standardı (Codex'in yapmadığı ikinci inceleme) | 1 · `4ca1530c` | FAIL, 3 P1 açık; standart belgesinde listeli |
| Kod | 2 · `35a5caf0`, `ffe14e64` | PASS, P0 0, P1 0 |
| Güvenlik | 2 · `35a5caf0`, `ffe14e64` | PASS, P0 0, P1 0 |
| Yalnız 2. tur P2 düzeltmeleri | 3 · commit yok | PASS, P0 0, P1 0 |
| Kod ve güvenlik, `Bash`'siz denetçiler | 1 · `124b6f5d` | FAIL, 1 P1: testler bu commit'te tek başına koşmamıştı. Koşuldu |
| Kod | 2 · `1ceee935` | PASS, P0 0, P1 0; test çıktısını okuyamadı |
| Güvenlik | 2 · `1ceee935` | PASS, P0 0, P1 0; kapının kendi oturumunda reddettiğini gördü, test çıktısını okuyamadı |
| Güvenlik, agent otonomisi ve bilgi erişimi kuralı | 1 · `1cb4635d` | PASS, P0 0, P1 0; 5 P2 (öncelik cümlesi fazla geniş, yetki koşulları zamanlanmış göreve uymuyor, iki eksik soru, belirsiz RUNG 2 atfı). Beşi düzeltildi |
| Güvenlik, aynı kuralın düzeltilmiş hâli | 2 · `2d370e4e` | PASS, P0 0, P1 0; 3 P2 açık, aşağıda |

Raporların tamamı ve test çıktıları: `~/Developer/.hebun-backups/codex-kaldirma-20261231/claude-denetim/`.

İlk üç turdaki denetçilerin `Bash` aracı da vardı; salt okuma talimatla sağlandı. Tablodaki commit'ler eski branch'tedir.

## Kalan işler
- P2, otonomi kuralı: denetçi sorusunda tek kullanımlık iznin süreli olması açık yazılsın; araştırma otomasyonunda tekil kayıt yetki
  revizyonunu da içeriyor, kural bunu ansın; test "Belirsizlik yetki sayılmaz" ve "Sunucu her adımda yetkiyi yeniden doğrular"
  cümlelerini ve denetçi ölçütlerinin metnini de sabitlesin.
- Director: birleştirme. Sıra: (1) `chore/codexsiz-denetim`; (2) PR 38, yereldeki yayımlanmamış commit'leriyle
  ve üstündeki `feat/bridge-codexsiz` ile; (3) Experience 2.0 tasarım belgeleri. İlk ikisi ayrı dosyalara dokunur.
- V3 closure ve EB-ASUS-REVIEWER-ROLE-1 kapanışı PR 38'in teslimatıyla yazılır: ASUS aracı 2026-12-23'te kuruldu, EB-005'i
  `mac/claude-reviewer` inceledi. Yeni `bridge.py`'nin ASUS'a kurulması gerekmez; ret Mac'te, imzadan önce olur.
- Tasarım standardının üç P1'i ve Director'ın 2026-12-31 onay kararları `docs/experience-2-onay-kararlari` branch'indedir.
- P2, önceden var: `bridge.py` korunan yolu büyük-küçük harfe ve sondaki `/` işaretine duyarlı karşılaştırıyor; PR 38 ile düzeltilir.
- Birleştirmeden sonra ana klasör (`Hebun AI`) güncellenir; yoksa oradan açılan oturum kuralı görmez.
- `feat/bridge-codexsiz` birleşene kadar köprü sözleşmesi `mac/codex` kimliğini anar; ASUS görevi o kimlikle tamamlanmaz.
- Söz prototipinin kaydı `docs/ilerleme/soz-prototip.md`, tasarım branch'indedir.
- Üründeki `/director/providers/codex` benzetim ekranı süreçle ilgili değildir. `hebun-experience-2-pages.md` onu T1'de kapatır;
  tasarım onayından önce uygulama kodu değişmez.

## Nereden devam edilir
Branch'leri Git ile doğrula, "Kalan işler"in ilk maddesinden başla.
