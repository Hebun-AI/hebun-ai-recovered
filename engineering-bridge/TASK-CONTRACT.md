# Engineering Bridge — görev sözleşmesi

Bir görev tek dosyadır: `engineering-bridge/tasks/EB-001.md`. Claude Code ve Codex aynı dosyayı okur, aynı
aracı kullanır: `python3 engineering-bridge/bridge.py`. Görev yetki vermez, yalnız daraltır; `CLAUDE.md`
gate'leri aynen geçerlidir. Aşağıdaki kuralları araç uygular; "yalnız kural" yazanlar araçla denetlenmez.

## Akış

    bridge.py check   EB-001                      biçim ve yasaklar
    bridge.py approve EB-001                      yalnız insan, terminalde; needs_approval boşsa gerekmez
    bridge.py start   EB-001 --as mac/claude      görevi alır, süre başlar
    bridge.py run     EB-001 1 --as mac/claude    1 numaralı komutu sınırlarla çalıştırır
    bridge.py finish  EB-001 --as mac/claude      commit edilmiş işi incelemeye verir
    bridge.py brief   EB-001                      sözleşme, görev, izinli ve değişen yollar, kod
    bridge.py review  EB-001 PASS --as mac/codex --brief KOD   diğer agent; PASS veya FAIL
    bridge.py cancel  EB-001 --as human           herkes iptal edebilir
    bridge.py status  EB-001  /  bridge.py audit

Durum: `ready` → `started` → `review` → `done`; ayrıca `blocked`, `cancelled`. Durum yalnız denetim
kaydından türetilir. `blocked`, `cancelled` ve `done` kesindir; devam için yeni numaralı görev açılır.
`done` push, merge veya deploy izni değildir.

## Kurallar

- **Yetki.** Yalnız `owner` başlatır ve çalıştırır, yalnız `reviewer` inceler; ikisi farklı agent'tır. Makine adı
  doğrulanır. Agent adı beyandır (yalnız kural). Branch `main` olamaz; `base`, HEAD'in atası olmalıdır.
- **Kapsam.** `base`'ten beri değişen her dosya `paths` içinde veya görev dosyası olmalıdır. Korunan yollar
  (`.github/`, `CLAUDE.md`, `AGENTS.md`, bu sözleşme ve araç, `apps/dashboard/src/db/`) `protected-paths` onayı ister.
  `.gitignore` kapsamındaki dosyalar denetlenmez; güvenli listedeki komutlar seçenek (`-o`, `--fix`) alamaz.
- **Komutlar.** Yalnız `commands` içindekiler çalışır, shell sözdizimi yoktur. Güvenli listede olmayan komut
  `needs_approval` içinde de yazılmalıdır. Push, merge, deploy, sudo, ssh, servis, sistem paketi, migration ve sır
  okuma komutları onayla bile çalışmaz. Görev komutu dışındaki araç kullanımını agent'ın kendi izinleri sınırlar.
- **İnsan onayı.** Sözleşmenin o hâline bağlıdır, 24 saat geçerlidir, verildiği makinede geçerlidir. Agent onay
  komutunu çalıştırmaz, terminal taklit etmez (yalnız kural). Araç bunu zorlaştırır ve kaydeder, kimlik kanıtlamaz.
- **Süre.** `minutes` (1–240) görevin toplam süresidir. Dolunca çalışan süreç grubu durdurulur, görev `blocked` olur.
- **Kaynak.** `memory_mb` (64–4096) süreç grubunun toplam RSS sınırıdır, 0,2 saniyede bir ölçülür. Komut çıktısı 20 MB ile
  sınırlıdır. Aynı anda tek komut çalışır. Kendi oturumunu açan alt süreç bu ölçümden kaçar; ASUS'ta asıl tavan
  servisin cgroup sınırıdır.
- **Tekrar deneme.** Bir komutun üçüncü başarısızlığında görev `blocked` olur.
- **Mükerrer görev.** Aynı numara ikinci kez başlamaz. Bir branch'te tek açık görev olur. Açık veya bitmiş bir görevle
  aynı hedef ve yollara sahip görev başlamaz. Denetim tek klon içindedir; Mac ile ASUS arasında `owner` ve branch
  sahipliği ayırır.
- **İnceleme bağlamı.** İnceleyen önce `brief` çıktısının tamamını okur; `review` onun kodu olmadan kayıt yapmaz. Kod
  sözleşme, görev veya HEAD değişince geçersizdir. Kod metnin alındığını gösterir, okunduğunu kanıtlamaz.
- **İptal.** Çalışan komut birkaç saniyede durdurulur. Dosyalar geri alınmaz. Görev dosyası bozulsa bile çalışır.
- **Denetim.** Her olay zaman, agent, makine, branch ve sözleşme özetiyle `<git common dir>/engineering-bridge/audit.jsonl`
  dosyasına eklenir. Kayıtlar zincirlidir; bozulursa araç durur. Dosya sonundan silinen kayıt ve bütün zincirin yeniden
  yazılması fark edilmez.
- **Sırlar.** Bilinen sır kalıbı içeren görev reddedilir. Komuta yalnız `PATH HOME LANG TMPDIR` geçer. Komut çıktısı `logs/`
  altında yalnız yerelde kalır; sır yazdıran komut göreve konmaz (yalnız kural).
- **Belirsizlik.** Kapsam belirsizse tahmin edilmez; soru `Devir` bölümüne yazılır ve durulur (yalnız kural).

## Görev dosyası

    ---
    id: EB-000
    owner: mac/claude
    reviewer: mac/codex
    branch: feat/ornek
    base: <40 karakter commit>
    paths: ["ornek/klasor/"]
    cwd: .
    commands: ["git diff --check"]
    minutes: 60
    memory_mb: 2048
    needs_approval: []
    ---
    ## Hedef
    ## Kabul
    ## Kapsam dışı
    ## Devir
    ## İnceleme

Üst bölüm ile ilk üç başlık başlangıçtan sonra değişmez. `Devir`: son commit, kalan iş, soru.

## Heby taslağından göreve

1. Hebun'da Heby'den `operational-plan` taslağı istenir: "Yalnız şu üç başlıkla yaz, başka başlık ve giriş cümlesi ekleme:
   `## Hedef`, `## Kabul`, `## Kapsam dışı`." Taslak mevcut revizyon incelemesiyle onaylanır; karar Hebun'un kaydında kalır.
2. Onaylı metin ve `work-artifact/<id>@<revizyon>` referansı kopyalanır (Mac):

        pbpaste | bridge.py import EB-003 work-artifact/<id>@<revizyon>

   Metin sözcüğü sözcüğüne alınır, özeti `source` alanına yazılır; sonradan değişirse görev reddedilir. Bir revizyon tek
   görev olur. Taslak yetki taşımaz: yol, komut, süre ve belleği insan doldurur.
3. `approve` zorunludur (Mac, terminal). Onay `approvals/EB-003.json` ile taşınır; `sync.py send`, bu Mac'in kaydında olmayan
   onayı göndermez; ASUS yalnız Mac'ten gelen commit'teki onayı sayar.
4. ASUS: `start`, `run`, commit, `finish`. `finish` görevin kaydını `asus/evidence-EB-003` dalına koyar.
5. Mac: `sync.py fetch`, `bridge.py adopt EB-003 --as mac/codex`, `brief`, `review`. `bridge.py result EB-003` Brain için özet basar.

**Açık sınır (EB-APPROVAL-SIGNATURE-1):** Onay kaydı imzasızdır. ASUS, onayı Mac'ten gelen commit'e güvenerek sayar; `asus` SSH hesabıyla
`sync.py` dışında gönderilen uydurma bir onayı ayırt edemez. İmza gelene kadar ASUS'taki güncelleme ve görev izni insandadır.

Araç Hebun'a bağlanmaz: taslağın orada onaylandığını insan beyan eder. ASUS'un kaydı ASUS'un beyanıdır; Mac kapsamı, sözleşmeyi
ve commit'i kendisi denetler.

## Makineler arası devir

    Mac:  sync.py send    → ASUS: sync.py take    sonra `git switch -c asus/<iş> refs/mac/heads/<branch>`
    Mac:  sync.py fetch   ASUS'un `asus/` branch'lerini okur, sonra `git merge --ff-only refs/asus/<iş>`

- ASUS yalnız `asus/` branch'lerinde çalışır; Mac'e yalnız onlar döner. Görev `owner: asus/claude` ile açılır.
- Yalnız ileri: yeniden yazılmış branch reddedilir, ayrışmayı Mac çözer. Araç birleştirme ve push yapmaz.
- Gönderirken bütün geçmiş, alırken gelen commit'ler sır için taranır.
- Denetim kaydı ve onaylar makineler arasında taşınmaz; her klon kendi kaydını tutar.
