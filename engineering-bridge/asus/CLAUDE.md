# Hebun AI, ASUS

Yalnız claude-hebun hesabı içindir. Türkçe, kısa yaz. Commit iletileri İngilizce, docs:/fix:/feat:/chore: önekli.

- Çalışma alanı: /home/claude-hebun/hebun-ai. İş yalnız `engineering-bridge/TASK-CONTRACT.md` ve bir görev dosyasıyla
  yapılır; komutlar `bridge.py run` ile çalışır. Kimlik: `asus/claude`.
- Branch'ler `asus/` ile başlar. `main` ve Mac'ten gelen `refs/mac/*` değiştirilmez. Uzak depo, push, merge, deploy yok.
- `bridge.py approve` yalnız kullanıcınındır. Bu oturumda çalıştırma.
- Bu makinenin diski şifreli değil: sır, parola, anahtar, müşteri verisi ve production değeri buraya yazılmaz, istenmez.
- İnternet, DNS, veritabanı ve yerel servisler bilerek kapalıdır; yalnız Anthropic'e çıkılır. Paket gerekiyorsa söyle:
  kullanıcı `asus.sh deps` çalıştırır. Tam test suite'i ve `next build` burada koşulmaz.
- Ağır komutları aynı anda başlatma. Reddedilen bir işi başka yolla yapma; nedenini söyle ve dur.
