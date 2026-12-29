# 2027 Vizyon Günlüğü

**Siteyi aç:** https://nurooo321.github.io/vision-board2027/

Sayfaları gerçek kâğıt gibi çevrilen, etkileşimli 2027 vizyon günlüğü. React, TypeScript, Vite ve [page-flip](https://github.com/Nodlik/StPageFlip) (react-pageflip'in motoru) ile yapıldı. Türkçe ve İngilizce.

## Başlatma

Node.js 20 veya üstü gerekir.

```bash
npm install
npm run dev      # geliştirme: http://localhost:5173
npm run build    # üretim: dist/index.html (tek dosya)
npm run preview  # üretim sürümünü dener
npm run site     # docs/ klasöründeki yayını günceller
```

## Kişiselleştirme

- **Metinler:** Günlükte yazının üstüne dokun ya da `src/content.ts` dosyasını düzenle.
- **Çıkartmalar:** Bir çıkartmaya dokun; değiştir, büyüt, döndür, sil ya da yenisini ekle. Kendi fotoğrafından da çıkartma yapabilirsin.
- **Fotoğraflar:** Bir fotoğrafa dokunup "Kendi fotoğrafımı koy" de. Toplu eklemek için `public/assets.json` oluştur:

```json
{ "assets": [{ "path": "photos/ben.jpg", "slot": "in.a", "approved": true }] }
```

`slot` isteğe bağlıdır; yazılmazsa fotoğraflar `src/pages.tsx` içindeki `SLOTS` sırasıyla yerleşir.

Düzenlemeler ve işaretler yalnızca kullanılan tarayıcıda saklanır.

## Kısayollar

Ok tuşları: sayfa çevir. Home / End: kapaklar. Ctrl+Z: geri al. Filmde Boşluk: duraklat, Esc: çık.

## Dosyalar

| Dosya | İçerik |
| --- | --- |
| `src/content.ts` | Bütün metinler ve ay renkleri |
| `src/photos/`, `src/photos.ts` | Fotoğraflar, kesik çıkartmalar, altyazılar |
| `src/art.tsx` | Çizilmiş çıkartmalar ve nazar boncuğu |
| `src/pages.tsx` | 16 çift sayfa ve kapaklar |
| `src/App.tsx` | Kitap, sekmeler, film modu |
| `src/cutout.ts` | Fotoğraftan çıkartma kesme |
| `src/save.tsx`, `src/audio.ts`, `src/store.ts` | PNG, ses, kayıt |

Yazı tipleri: Caveat ve Playfair Display (SIL Open Font License).

Fotoğraf kaynakları: `CREDITS.md`.
