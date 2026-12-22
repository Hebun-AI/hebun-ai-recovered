# Engineering Bridge — görev sözleşmesi

Bir görev tek dosyadır: `engineering-bridge/tasks/EB-001.md`. Sahip ve inceleyici aynı dosyayı okur, aynı
aracı kullanır: `python3 engineering-bridge/bridge.py`. Görev yetki vermez, yalnız daraltır; `CLAUDE.md`
gate'leri aynen geçerlidir. Aşağıdaki kuralları araç uygular; "yalnız kural" yazanlar araçla denetlenmez.

## Akış

    bridge.py check   EB-001                      biçim ve yasaklar
    bridge.py approve EB-001                      yalnız insan, terminalde; needs_approval boşsa gerekmez
    bridge.py start   EB-001 --as mac/claude      görevi alır, süre başlar
    bridge.py run     EB-001 1 --as mac/claude    1 numaralı komutu sınırlarla çalıştırır
    bridge.py finish  EB-001 --as mac/claude      commit edilmiş işi incelemeye verir
    bridge.py brief   EB-001                      sözleşme, görev, izinli ve değişen yollar, kod
    bridge.py review  EB-001 PASS --as mac/claude-reviewer --brief KOD --report DOSYA   inceleyici; PASS veya FAIL
    bridge.py cancel  EB-001 --as human           herkes iptal edebilir
    bridge.py status  EB-001  /  bridge.py audit

Durum: `ready` → `started` → `review` → `done`; ayrıca `blocked`, `cancelled`. Durum yalnız denetim
kaydından türetilir. `blocked`, `cancelled` ve `done` kesindir; devam için yeni numaralı görev açılır.
`done` push, merge veya deploy izni değildir.

## Kurallar

- **Yetki.** Yalnız `owner` başlatır ve çalıştırır, yalnız `reviewer` inceler; ikisi farklı roldür. Sahip `claude` veya
  `codex`, inceleyici ayrıca `claude-reviewer` olabilir; `claude-reviewer` hiçbir zaman sahip olamaz. Codex isteğe bağlıdır.
  Makine adı doğrulanır. Agent adı beyandır (yalnız kural). Branch `main` olamaz; `base`, HEAD'in atası olmalıdır.
- **Kapsam.** `base`'ten beri değişen her dosya `paths` içinde veya görev dosyası olmalıdır. Korunan yollar
  (`.github/`, `CLAUDE.md`, `AGENTS.md`, bu sözleşme ve araç, `apps/dashboard/src/db/`) `protected-paths` onayı ister.
  `.gitignore` kapsamındaki dosyalar denetlenmez; güvenli listedeki komutlar seçenek (`-o`, `--fix`) alamaz.
- **Komutlar.** Yalnız `commands` içindekiler çalışır, shell sözdizimi yoktur. Güvenli listede olmayan komut
  `needs_approval` içinde de yazılmalıdır. Push, merge, deploy, sudo, ssh, servis, sistem paketi, migration ve sır
  okuma komutları onayla bile çalışmaz. Görev komutu dışındaki araç kullanımını agent'ın kendi izinleri sınırlar.
- **İnsan onayı.** Sözleşmenin o hâline bağlıdır, 24 saat geçerlidir. Agent onay komutunu çalıştırmaz, terminal taklit
  etmez (yalnız kural). `mac/` görevinde onay bir kayıttır, kimlik kanıtlamaz. `asus/` görevi her zaman imzalı onay ister.
- **Süre.** `minutes` (1–240) görevin toplam süresidir. Dolunca çalışan süreç grubu durdurulur, görev `blocked` olur.
- **Kaynak.** `memory_mb` (64–4096) süreç grubunun toplam RSS sınırıdır, 0,2 saniyede bir ölçülür. Komut çıktısı 20 MB ile
  sınırlıdır. Mac belleği sıkışıp takasa yazarsa RSS eksik ölçer. Aynı anda tek komut çalışır. Kendi oturumunu açan alt süreç bu ölçümden kaçar; ASUS'ta asıl tavan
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

## İnceleme

İnceleyici işi yapan oturum değildir: yeni, temiz bağlamlı ve salt okunur başlatılır; ona `brief`, görev ve commit verilir, sahibin
sonucu veya gerekçesi verilmez (yalnız kural). Yazdığı rapor şu satırların her birini bir kez taşır, gerisi serbesttir:

    Commit: <40 karakter>
    Brief: <brief kodu>
    Verdict: PASS | FAIL
    Open P0: 0
    Open P1: 0

Açık P0 veya P1 varken PASS kabul edilmez. Rapor denetim kaydının yanına kopyalanır, özeti kayda girer; `audit` sonradan değişen veya
silinen raporu bildirir. Bu, neyin raporlandığını kanıtlar; **kimin yazdığını kanıtlamaz**. Bu yüzden `done` bir yetki değildir:
`main`'e giden yol Director onaylı PR'dır.

ASUS görevinde inceleyici `mac/claude-reviewer` (varsayılan) veya `mac/codex` olur; inceleme Mac'te yapılır, `claude-reviewer`
ASUS'ta çalışamaz. ASUS'taki kurulu araç ve yürütücü bu sürüme onaylı bir adımla geçene kadar orada yeni görev açılmaz.

## Görev dosyası

    ---
    id: EB-000
    owner: mac/claude
    reviewer: mac/claude-reviewer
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
3. Görev dosyası commit edilir, sonra `approve` (Mac, terminal, imza), sonra yalnız `approvals/EB-003.json` commit edilir, `sync.py send`.
4. ASUS: commit, sonra `hebun-task EB-003 start`, `run 1`, `finish`.
5. Mac: `sync.py result`, `bridge.py adopt EB-003 --as mac/claude-reviewer`, `brief`, `review` (raporla). `bridge.py result EB-003` Brain için özet basar.

Araç Hebun'a bağlanmaz: taslağın orada onaylandığını insan beyan eder. Kayıt hakemin beyanıdır; Mac kapsamı, sözleşmeyi
ve commit'i kendisi denetler.

## Hassas veri ve iki yönlü aktarım

- `sync.py send`, `origin/main`'de olmayan commit'leri push kancasının kullandığı Mac korumasından geçirir. Koruma yoksa ya da
  denetleyemezse gönderim olmaz. `fetch` ve `result` gelen her dalı önce ayrı bir yerde aynı korumayla tarar; bulgulu dal adını almaz.
- Koruma desen ve metin karşılaştırmasıdır. Oturuma veya telefondan yazılan metni görmez: private kayıt içeriği hiçbir ASUS
  görevine veya mesajına yazılmaz.
- Heby taslağından gelen görev kayıt kimliği (UUID) taşır ve korumaya takılır; nasıl taşınacağı ayrı Director kararıdır.
- ASUS'un Mac'e önerisi `asus/oneri-*` dalında `engineering-bridge/proposals/` altında düz metindir, `tasks/` altına konmaz ve
  yetki vermez. İnsan ondan yeni numarayla `owner: mac/claude` görevi yazar. Görev numarasını yalnız Mac verir.

## İmzalı onay ve yürütücü

`approve`, ASUS görevinde şu metni imzalar: görev numarası, sahip, sözleşme özeti (yol, komut, süre, bellek, hedef), onay istenen işler,
commit, veriliş ve bitiş zamanı (en çok 24 saat). ASUS'ta görevi agent değil, ayrı hesaptaki hakem açar ve çalıştırır; tasarım ve sınırlar
`RUNNER-DESIGN.md` içindedir. Agent yalnız ister, kendi commit'ini gönderir:

    /usr/local/lib/hebun-runner/hebun-task EB-005 start | run 1 | finish | cancel | status

- Görev tam imzalanan commit'ten başlar, bir numara bir kez başlar. Her çalıştırma temiz kopyada, o anki commit iledir; `finish` her komutun
  tam o commit için geçmiş olmasını ister.
- `memory_mb` kopyayı da kapsar (repo yaklaşık 200 MB); ASUS görevinde 512'den az yazılmaz.
- Agent'ın kendi kabuğunda çalıştırdığı komut kanıt sayılmaz.
- Mac: `sync.py result`, `bridge.py adopt EB-005 --as mac/claude-reviewer`. `adopt` yalnız hakemin verdiğini okur ve imzayı, commit'i, yolları, zamanı yeniden denetler.

**Anahtar.** Yalnız kullanıcı, kendi terminalinde, bir kez. Gizli kısım Secure Enclave'den çıkmaz, her imza Touch ID ister. PIN sorusunda Enter'a basılır:

    sc_auth create-ctk-identity -l hebun-approval -k p-256-ne -t bio
    cd "$(mktemp -d)" && ssh-keygen -w /usr/lib/ssh-keychain.dylib -K -N ""
    mv -n id_ecdsa_sk_rk ~/.ssh/hebun_approval; mv -n id_ecdsa_sk_rk.pub ~/.ssh/hebun_approval.pub

Yedek yol, parolalı `ssh-ed25519`: parola hiçbir dosyaya, Keychain'e veya `ssh-add` ile agent'a verilmez.

**Kurulum (ayrı onay).** `runner/` dosyaları, `bridge.py`, `apps/dashboard/package.json`, `package-lock.json` ve açık anahtar ASUS'ta tek klasöre kopyalanır;
`/home/claude-hebun` içine asla. Kullanıcı Mac'te aynı klasörde `bash setup.sh sum hebun_approval.pub` çalıştırır; ASUS'ta önce `setup.sh` özetini
karşılaştırır, sonra `sudo bash setup.sh trial`, `install hebun_approval.pub SUM`, `deps`. Geri alma: `setup.sh rollback`.

**Sınır.** Touch ID penceresi ne imzalandığını göstermez: Mac'teki araç değiştirilmişse ekran yanıltabilir. Kullanıcı başlatmadığı isteği reddeder;
ASUS'ta `start` yanıtındaki commit ve özeti Mac'tekiyle karşılaştırır.

## Makineler arası devir

    Mac:  sync.py send    → ASUS: sync.py take    sonra `git switch -c asus/<iş> refs/mac/heads/<branch>`
    Mac:  sync.py fetch   ASUS'un `asus/` branch'lerini okur, sonra `git merge --ff-only refs/asus/<iş>`

- ASUS yalnız `asus/` branch'lerinde çalışır; Mac'e yalnız onlar döner. Görev `owner: asus/claude` ile açılır.
- Yalnız ileri: yeniden yazılmış branch reddedilir, ayrışmayı Mac çözer. Araç birleştirme ve push yapmaz.
- Gönderirken bütün geçmiş, alırken gelen commit'ler sır için taranır.
- Denetim kaydı makineler arasında taşınmaz; her klon kendi kaydını tutar.
