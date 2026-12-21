# Gerçek depo denemesi — hazırlık planı (2026-12-21)

Durum: **hazırlık**. Deneme başlatılmadı. Commit ve kalıcı kurulum yok. Başlatmak için kullanıcı onayı ve sudo gerekir.

## 1. Dondurulmuş dosyalar
- `REVIEWED.sha256`: 16 dosya (araçlar, unit'ler, `setup.sh`, testler, `package.json`, `package-lock.json`).
- Bu hash'ler, ASUS'ta TRIAL OK veren ikinci sentetik denemenin (`hebun-runner-trial.MZLXaR`) dosyalarıyla aynı. Tek fark `setup.sh`: sonradan yalnız `REAL_SHA256` kontrolü ve `TRIAL PATHS` satırı eklendi.
- `real.bundle` manifestte yok. Hedef makinede `setup.sh trial` onu `REAL_SHA256` ile karşılaştırır; hash verilmezse ya da uyuşmazsa hiçbir şey kurulmadan durur. Container'da doğrulandı: eksik hash'le ve yanlış hash'le STOP, ve geride bir şey kalmadı.
- Deneme klasörüne kopyalanan her dosya önce bu manifestle doğrulanır (`sha256sum -c`). Uyuşmazlık varsa deneme başlamaz.

## 2. Gerçek bundle
- Kaynak: yayımlanmış `origin/main` `69b8f98d`. Ağacı `bfb1fade…`, kopyayla birebir aynı.
- Bundle geçmiş taşımaz; tek, ebeveynsiz bir commit içerir.
- 5.539 dosya, 20 MB. sha256 `e70a5025984c2d12a2fd50caef207e9db2ca0044a7c80a6328357dc5eb67da7b`.
- `apps/dashboard/package.json` ve `package-lock.json`, dondurulmuş dosyalarla aynı.

## 3. Gizli bilgi taraması (değerler yazılmadı)
- Taranan: 5.539 dosya. NUL içerdiği için ilk taramada atlanan 5 dosya vardı: 3 PNG ve 1 ICO (görsel; metin taraması yapılmadı) ile 1 TypeScript dosyası (sonra ayrıca tarandı, eşleşme yok). `.env`, `.pem`, `.key`, `id_*`, `.npmrc`, kimlik bilgisi JSON'u ve arşiv dosyası yok.
- Kurallar: özel anahtar başlığı, AWS, GitHub, Slack, Anthropic, OpenAI, Stripe, Google, JWT, parolalı URL, Resend, Supabase, Vercel ve atanmış secret/parola/anahtar.
- 203 eşleşme:
  - 198'i `tests/` altında. 23'ü yüksek entropili. Değer şekline bakıldı: hepsi tireli sözcük dizisi test değeri. Özel anahtar eşleşmesi gövdesiz sahte bir başlık. Parolalı URL'lerin 11'i bağlamıyla incelendi (parola maskeli): adresler `127.0.0.1`, `example.com`, `.invalid` ya da `ep-example-123`; hiçbiri gerçek bir sunucu değil.
  - 5'i `src/` altında; hepsi yalnızca ortam değişkeni adı.
- Sonuç: gerçek gizli bilgiye işaret eden bir şey bulunmadı. Bu desen tabanlı bir taramadır; kanıt değil, makul güvencedir.

## 4. Bağımlılıklar
- 10 bağımlılık, 11 geliştirme bağımlılığı. Lockfile v3, 579 paket.
- Paketlerin hepsi `registry.npmjs.org`'dan geliyor ve hepsinin integrity hash'i var. git, file veya http kaynaklı bağımlılık yok.
- 6 paketin kurulum betiği var (esbuild ×3, sharp, fsevents, unrs-resolver). `npm ci --ignore-scripts` bunları çalıştırmaz; `tsc` bunlara ihtiyaç duymaz.
- TypeScript 5.9.3. Node v24.16.0; sha256'sı `setup.sh` içinde sabit.

## 5. İndirme ve ağsız çalışma ayrı aşamalar
- **İndirme (`deps`):**
  - Ayrı bir `hebun-deps-install` unit'inde, geçici bir kullanıcıyla (DynamicUser) çalışır.
  - Yalnız `package.json` ve lock'u stdin'den alır. Depo kodu bu aşamaya girmez.
  - Erişim: `ProtectHome`, `PrivateDevices`, `/srv` `/opt` `/mnt` ve docker/postgres/tailscale/dbus soketleri kapalı.
  - Ağ: yerel ağ, Tailscale ve loopback yasak; DNS (127.0.0.53) açık. Genel internet açık: yalnız registry ile sınırlı değil. npm, lockfile'daki adresleri ve integrity hash'lerini kullanır.
  - Sınırlar: MemoryMax=3G, swap 0, 30 dakika.
  - Sonuç root'a geçer ve lock karşılaştırılır.
- **Çalıştırma (iş):**
  - `PrivateNetwork=yes`.
  - `node_modules` salt okunur bağlanır (`BindReadOnlyPaths`).
  - İkinci sentetik denemede `the_work_sees_nothing` testi ASUS'ta ok verdi: dış ağa ve DNS'e erişim yok, yazma yok.

## 6. tsc sınırları
- **Mac ölçümü (`69b8f98d`):** `tsc --noEmit` geçti. 23 saniye; RSS en fazla 1,79 GB; bellek tepesi 2,53 GB; `.tsbuildinfo` 0,9 MB.
- **İşin sözleşmesi:**
  - bellek: `memory_mb=3500` (heap `--max-old-space-size=2304`), swap 0;
  - süre: 10 dakika (`RuntimeMaxSec`);
  - görev sayısı: en fazla 512;
  - disk: 2G tmpfs `/var/work` (depo yaklaşık 110 MB).
- **Üst sınırlar:** `hebun.slice` 5G. Başlatıcı, boş bellek 2 GB'ın altına inerse işi başlatmaz ya da durdurur.
- **CPU:** `CPUWeight=50`, `IOWeight=50`; canlı servislerin varsayılan payı 100. Sabit kota yok: `tsc` büyük ölçüde tek çekirdek kullanır, ASUS'ta 8 çekirdek var. Kota eklemek bir kod değişikliğidir; yeniden inceleme ve onay gerektirir. Bu planda eklenmedi.

## 7. `hebun.slice` dışında kalan test süreci
- Risk: root test süreci ve disk dolumunun sayfa önbelleği slice dışında kalıyor. İlk ASUS denemesinde oturum tepesi 3 GB'tı; büyük olasılıkla önbellek.
- Önlem: deneme sınırlı bir scope içinde çalıştırılır:
  `systemd-run --scope --unit=hebun-trial-outer -p MemoryHigh=2G -p MemoryMax=4G -p MemorySwapMax=0 -p CPUWeight=50 -p IOWeight=50`
- Container'da doğrulandı (MemoryHigh=1G, MemoryMax=1500M): disk dolumu ve bellek testleriyle TRIAL OK; tepe 1 GB'ta tutuldu; scope bitince kalmadı.
- İşler kendi unit'lerinde koşar; bu scope'un sınırına girmezler. Tüm deneme için tek bir tavan yok. En kötü durumda eşzamanlı toplam: dış scope 4G + `hebun.slice` 5G. `deps` (3G) testlerden sonra, `tsc`'den önce koşar. ASUS'ta yaklaşık 12,8 GB boş; başlatıcı ayrıca 2 GB'ı canlı servislere bırakır.

## 8. Komut (onay sonrası)
Yeni bir deneme klasörüne dosyalar ve `real.bundle` kopyalanır, ardından manifest doğrulanır. Sonra:
```
sudo env REAL_SHA256=e70a5025984c2d12a2fd50caef207e9db2ca0044a7c80a6328357dc5eb67da7b systemd-run --scope --unit=hebun-trial-outer -p MemoryHigh=2G -p MemoryMax=4G -p MemorySwapMax=0 -p CPUWeight=50 -p IOWeight=50 bash setup.sh trial 2>&1 | tee trial.log; echo "trial exit ${PIPESTATUS[0]}"
```
Gönderilecek dosya scratchpad'deki `real-69b8f98d.bundle`; hedefte adı `real.bundle` olur. Eski `real.bundle` dosyalarının hash'i farklıdır; kontrol onları reddeder. Komut ASUS'ta bash ile çalışır; sonucu `trial exit` satırı verir, son `echo` komutun çıkış kodunu taşımaz. `TESTS` boş bırakılır. Akış: 18 test → paketler (`deps`) → gerçek `tsc` → geri alma → purge → makine karşılaştırması.

## 9. Başarı ölçütleri
- `PREFLIGHT OK`, `CHECK OK` ve parola sorusu çıkmaması.
- İlk test turu: `Ran 18 tests … OK (skipped=1)`; atlanan yalnız gerçek depo testi.
- İkinci tur: `Ran 1 test … OK`; `test_type_check_of_the_real_repository` ok ve `tsc` çıktısı `ok:`.
- `trial exit 0`.
- `PACKAGES …` satırının görünmesi ve lock'un aynı olması.
- `PURGED`, `PASS the machine is as before`, `SNAPSHOTS equal`, `TRIAL OK`.
- Bağımsız kontroller:
  - önce ve sonra servis/PID/kullanıcı listesinin aynı olması;
  - kalıntı, bağlı dosya sistemi, başarısız unit ve sınama dosyası olmaması;
  - `/tmp` dosya sayısının değişmemesi;
  - `hebun-api` her 5 saniyelik örnekte 200 dönmesi;
  - boş belleğin hiçbir zaman 4 GB'ın altına inmemesi.

## 10. Durdurma koşulları
Dururum ve kullanıcıya haber veririm:
- herhangi bir parola sorusu (sudo dışında);
- `hebun-api` health yanıtının 200 dışında olması ya da iki örnek üst üste yanıt vermemesi;
- boş belleğin 3 GB'ın altına inmesi;
- beklenmeyen herhangi bir OOM: `hebun-trial-outer` scope'unda, `hebun.slice` içinde ya da başka bir yerde. Tek istisna, `test_memory_of_the_contract` sırasında `hebun-job`'un kasıtlı OOM'u;
- canlı servislerden birinin durması ya da yeniden başlaması (MainPID değişimi);
- manifest uyuşmazlığı;
- 20 dakikayı aşan süre.

Durdurma: deneme sekmesinde Ctrl-C, yani INT. Trap'ler geri alma ve purge'ü yapar. Bu yol container'da test edildi.

## 11. Geri alma
- **Otomatik:** trial trap'i, `rollback` ve `purge`.
- **Elle:** trap çalışamazsa (SIGKILL ya da elektrik kesintisi), deneme klasöründe:
  - `sudo bash setup.sh rollback`
  - `sudo env CLEAN=throw-away-key bash setup.sh purge`
  İkisi de tekrar çalıştırılabilir; yalnız tam yolları siler; bağlı dosya sistemi ya da takılı imaj varsa durur.
- Trial'ın kendi geçici yolları (`/root/hebun-trial.*` anahtar klasörü, iki snapshot dosyası, testlerin `TMPDIR` klasörü) çıktının başında `TRIAL PATHS` satırında yazar. Bu yollar elle, tam adlarıyla, sudo ile silinir. Geçici anahtar yalnız bu deneme içindir.
- Dış scope OOM ile öldürülürse trap çalışmayabilir; o durumda bu elle geri alma yolu izlenir.
- Sonra bağımsız kontroller (madde 9) yapılır. `PROBE FILES LEFT` görülürse dosyalar silinmez; kullanıcıya rapor edilir.
- Önceki deneme klasörleri, snapshot kanıtları ve eski geçici dosyalar korunur.
