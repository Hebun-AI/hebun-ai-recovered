# Ayrı yürütücü — tasarım (EB-RUNNER-1)

Durum: kod `runner/` içinde, Mac'te ve aynı Ubuntu/systemd sürümünde konteynerde denendi. ASUS'a kurulmadı; kurulum ayrı onaydır.

## Karar

Agent önerir, hakem karar verir, tek kullanımlık iş kullanıcısı çalıştırır. Üçü ayrı kimliktir.

| Kim | Ne yapar | Neyi değiştirebilir |
|---|---|---|
| `claude-hebun` (mevcut) | Kod yazar, commit eder, hakemden iş ister | Yalnız kendi kopyası |
| `hebun-gate` (yeni hesap, girişsiz) | İmzayı, commit'i, kapsamı denetler; süreyi ve kaydı tutar; sonucu Mac'e çıkarır | Yalnız kendi kayıt klasörü |
| iş kullanıcısı (`DynamicUser`, kalıcı hesap yok) | Onaylı tek komutu çalıştırır, biter, silinir | Yalnız o işin geçici klasörü |
| root | Araç, açık anahtar, birim dosyaları; işi başlatan ve durduran başlatıcı | Yalnız kullanıcının `sudo` komutuyla |

Hakem ile çalıştıran neden ayrı: test, `eslint` ve `tsc` agent'ın yazdığı kodu çalıştırır. Hakemin hesabında çalışsalar
o kod onay kaydını silebilirdi.

## Akış

    claude-hebun ─istek─▶ hebun-gate.socket ─▶ hebun-gate@ ─iş─▶ hebun-job.socket ─▶ başlatıcı (root) ─▶ hebun-job (tek kullanımlık)
                                                  └─sonuç─▶ çıkış klasörü ─▶ Mac (`fetch`, `adopt`, inceleme)

- İki socket da systemd'nindir (`Accept=yes`): her istek kısa ömürlü bir süreçtir. Sürekli çalışan program, `sudo` ve polkit kuralı yoktur.
- `hebun-gate.socket` yalnız `claude-hebun` grubuna, `hebun-job.socket` yalnız `hebun-gate` grubuna açıktır. Yerleri `/var/lib` altıdır; mevcut servis
  oraya bugünkü ayarıyla ulaşır.
- **Başlatıcı** yaklaşık yirmi satırdır ve yalnız hakemden tek satır tanır: `SANİYE MB`. Durdurma ayrı komut
  değildir: hakem bağlantıyı kapatınca veya ölünce başlatıcı işi öldürür. İki tam sayıyı sınırlarıyla denetler, sabit seçeneklerle
  `systemd-run --pipe --wait` çağırır (`DynamicUser`, `RuntimeMaxSec`, `MemoryMax`, tek sabit birim adı). Komutu ve dosyaları yorumlamaz; onlar doğrudan işe akar.
  Root gerekir, çünkü süreyi ve belleği işin kendi kodundan bağımsız uygulayabilen systemd'dir.
- İstek tek satırdır: `EB-005 start`, `run 2`, `finish`, `cancel`, `status`. Komut, yol, süre veya seçenek taşıyamaz; hepsi imzalı sözleşmeden okunur.
- `start`, `run`, `finish` isteğinin ardından agent bütün geçmişiyle bir Git bundle akıtır (bugün yaklaşık 57 MB, üst sınır 300 MB). Hakem onu
  `fsckObjects` ile kendi deposuna alır. Agent'ın `.git` klasörüne, ayarına ve index'ine hiç bakmaz.

## Hakemin kuralları

1. **start:** imza, görev, özet ve süre geçerli; gelen commit, imzalanan commit ile onay dosyasından ibaret; numara hiç kullanılmamış.
   Önce kullanım kaydı diske yazılır, sonra görev başlar. Bitiş zamanı `minutes` ile imza süresinin erken olanıdır.
2. **run N:** görev açık; gelen commit imzalanandan türemiş; değişen her yol izinli. Commit'in temiz kopyası, komut, görevin
   kalan süresi ve `memory_mb` değeri gönderilir.
   `package-lock.json`, kurulu paketlerinkiyle aynı değilse durur. `git diff --check` iş kullanıcısına gitmez, hakem kendisi yapar.
3. **finish:** her komutun son çalışması tam bu commit için başarılı. Hakem işi ve kaydı tek bundle olarak çıkış klasörüne koyar.
4. **cancel, süre sonu, üç başarısızlık:** kalıcı bitiş. Önce bitiş kaydedilir, sonra bağlantı kapanır ve bütün iş grubu
   ölür. Hakem çökerse de öyle; başlatıcı da çökerse systemd işi görevin kalan süresinde öldürür; bitmiş görevin sonucu sayılmaz.
   İptal, kurulumda ayrılmış bir dosyaya yazılır; dolu disk onu engellemez. Agent yalnız açık görevi iptal eder; kullanıcı `setup.sh cancel EB-005` ile
   her zaman, başlamamış görevi de. `finish` sonrasında iptal Mac'tedir: `bridge.py cancel`.
5. Belirsizlik, bozuk kayıt, eksik anahtar veya dolu disk: ret.

Kayıt ve depo `/var/lib/hebun-gate` içindedir. Agent bu kaydı okuyamaz, değiştiremez.
Mac, `asus/` görevlerini artık agent'ın deposundan değil yalnız çıkış klasöründen alır; `adopt` imzayı ve kapsamı yeniden denetler.

## Agent kendi yetkisini neden değiştiremez

- **Doğrulayıcı, açık anahtar, servisler:** root'a ait, agent için salt okunur. Repo içindeki `bridge.py` değişse de hakem root kopyasını çalıştırır.
- **Onay ve kullanım kaydı:** başka hesabın kapalı klasöründe.
- **Claude izinleri:** agent'ın kendi ayarı yalnız kendi korumalı alanındaki izin sorularını etkiler; hakeme, anahtara, kayda yetki vermez.
  Root'a ait Claude kuralları (`allowManagedPermissionRulesOnly`) ikinci katman olarak eklenebilir; mevcut servisi değiştirir ve Remote Control'de
  geçerliliği belgelenmemiştir. Bu yüzden tasarımın dışındadır, ayrı karardır.
- **Kabuk:** agent kendi klasöründe komut deneyebilir. Bu yetki vermez: sonucu kanıt sayılmaz, Mac'e çıkmaz, görev açmaz.

"Yetki gerektiren işlem" şudur: görev açmak, sayılan bir çalıştırma, sonucu Mac'e çıkarmak, aracı, anahtarı veya birimi değiştirmek. İlk üçü yalnız hakemden,
sonuncusu yalnız kullanıcının `sudo` komutundan geçer. İleride eklenecek her yetki de hakeme eklenir, agent hesabına değil.

## Sınırlar

| | `hebun-gate@` | iş |
|---|---|---|
| Ağ | yok | yok |
| Görebildiği | kendi klasörü, root kopyaları, çıkış klasörü | gönderilen kopya, salt okunur paketler |
| Bellek | bağlantı başına 512 MB | sözleşmedeki `memory_mb`, en çok 4 GB; çekirdek uygular |
| Süre | en çok 4 saat | görevin kalan süresi; systemd uygular |
| Disk | 4 GB'lık ayrı dosya sistemi | yok; yalnız işin kendi `/var/work` klasörü, 2 GB `tmpfs`, kendi bellek tavanından düşer |
| Aynı anda | 4 bağlantı, tek çalıştırma | 1 |

İkisi de `NoNewPrivileges`, boş yetki kümesi, `ProtectSystem=strict`, `ProtectHome=yes`, gizli `/run` ile çalışır. Hakemin klasörü sabit boyutlu bir
disk imajıdır (`/var/lib/hebun-gate.img`): kötü niyetli gönderimler makinenin diskini dolduramaz, en kötüsü hakem ret verir. Biten görevin
gönderimleri silinir, kullanım kaydı kalır. Paketler (yaklaşık 620 MB) root'a aittir; yalnız `setup.sh deps` yeniler, kurulum betikleri çalışmaz.

## Mevcut servisler

- Hiçbir mevcut birim, hesap, SSH ayarı veya firewall kuralı değişmez; `claude-rc-hebun` dahil. Önceki taslağın o servise eklediği satır geri alınır.
- Hakem ve iş kendi `hebun.slice` grubunda, toplam 5 GB tavanla ve takas alanı kullanmadan (`MemorySwapMax=0`) çalışır; `claude.slice` bütçesini kullanmaz.
- Öncelik mevcut servislerindir. Başlatıcı, boş bellek istenenden en az 2 GB fazla değilse işi başlatmaz; iş sürerken makinedeki boş bellek 2 GB'ın
  altına inerse işi durdurur. Kalıcı bütçe ayrılamaz: mevcut servislerin tavanları toplamı 14 GB, makine 17 GB, `tsc` ise 2,3 GB ister.
  **Kalan risk:** saniyenin altında ani bir artışta çekirdek araya girebilir ve kimi seçeceği garanti edilemez; `OOMScoreAdjust=900` işi olası aday yapar.
- Kurulum `runner/setup.sh` iledir: ön kontrol, tek kullanımlık anahtar ve uydurma repo ile tam deneme, önce/sonra farkı, geri alma. Geri alma kullanım
  kaydını silmez; kayıt ancak son kullanımdan 25 saat sonra, yani eski onayların hepsi geçersizken silinebilir.

## Kalan sınırlar

- Testi agent yazar; geçen test işin doğruluğunu kanıtlamaz. Codex incelemesi ve insan kararı bunun içindir.
- İş içindeki kod kendi çıkış kodunu yanıltabilir; kayda, deponun geri kalanına veya başka göreve ulaşamaz.
- Agent hesabı Anthropic'e veri gönderebilir; hakem bunu engellemez.
- Root, çekirdek ve systemd açığı kapsam dışıdır. Mac'teki araç değiştirilmişse imza ekranı yanıltabilir (bkz. `TASK-CONTRACT.md`).

## Dosyalar

`runner/gate.py` hakem, `launch.py` başlatıcı, `job.py` iş, `hebun-task` istemci, birim dosyaları, `setup.sh` kurulum. Testler: `test_gate.py` (kararlar, Mac),
`test_runner.py` (gerçek hesap ve sınırlar, `setup.sh trial` çalıştırır). İmza ve sözleşme kuralları `bridge.py` ile ortaktır.

Kabul, ASUS'ta gerçek hesaplarla:

1. Agent hesabından: kayıt, araç, anahtar, kural ve birim dosyalarını okuma/yazma denemeleri reddedilir; iş socket'ine bağlanamaz.
2. Sahte, değişmiş, süresi geçmiş, kullanılmış onay; kapsam dışı commit; bozuk, büyük, yarım bundle; tanınmayan istek satırı reddedilir.
3. Agent kaydı, deposunu ve `.git` ayarını bozsa da hakemin kararı değişmez.
4. İş içindeki düşman kod hakemin klasörünü, agent'ın klasörünü ve ağı göremez; alt süreç bırakamaz; iptal, süre, bellek ve `tmpfs` aşımında bütünüyle ölür.
5. İş sürerken hakem öldürülürse iş saniyeler içinde, başlatıcı öldürülürse en geç görev süresinde biter. `kill -9`, dolu disk ve yeniden başlatmadan sonra kullanılmış onay kullanılmış kalır.
6. Boş bellek 2 GB'ın altına itildiğinde iş durur, mevcut servisler aynı süreçle çalışmaya devam eder; iş takas alanı kullanmaz.
7. Önce/sonra farkı yalnız bu tasarımın dosyaları, disk imajı, hesabı ve iki socket'tir; geri alma makineyi eski hâline getirir.
