# EB-003 — tamamlanmadı

ASUS oturumunun bildirimi, 2026-12-20, commit `5c5c0989`; kayıt ASUS'ta, Mac'ten denetlenmedi.

`npx --no-install tsc --noEmit`: çıkış 134, 42,2 s, tepe 1758 MB. Node "JavaScript heap out of memory" ile durdu. Görev sınırı
(3000 MB) ve servis tavanı (4 GB) aşılmadı; takılan, Node'un bu makinede kendiliğinden seçtiği heap sınırıdır. `eslint` çalıştırılmadı.

Sonuç: ASUS'ta `tsc` için heap sınırı komutta açıkça verilmelidir. 4 GB'ın yetip yetmediği bu görevle ölçülmedi.
