# Petalia

**Flowers that speak** — build a bouquet in 3D, learn what each flower means, write a card and send it as a link.

🌐 Live: https://al9afey81.github.io/PETALIA/

## About

Petalia is a reverse-engineering exercise: an independent clean-room rebuild of a flower-gift web app. Every screen and flow was studied from the outside and rebuilt from scratch, with its own name, copy and artwork.

- Bilingual: English and Arabic (RTL).
- 34 flowers modelled procedurally in 3D, petal by petal, with three.js.
- Studio to build a bouquet: flowers, vase, ribbon and wrap.
- Card writer, envelope, and a shareable gift link (all data is in the link, nothing is stored on a server).
- Ready bouquets, a "by feeling" guide and a personal journal (saved in your browser only).
- Works on desktop and iPhone.

## Tech

Plain HTML, CSS and JavaScript, no build step. three.js r170 is bundled in `vendor/three` (MIT licence, see `vendor/three/LICENSE`). Fonts load from Google Fonts.

## Run locally

Serve the folder over HTTP (ES modules don't load from `file://`), for example:

```bash
npx serve .
```

---

## بيتاليا

**ورود تتكلم**: نسّق باقتك بتقنية ثلاثية الأبعاد، واعرف معنى كل وردة، واكتب بطاقتك وأرسلها كرابط.

المشروع تجربة في الهندسة العكسية: إعادة بناء مستقلة لتطبيق إهداء ورود. درستُ كل شاشة ومسار من الخارج، ثم بنيت المشروع من الصفر باسم ونصوص ورسومات خاصة به. يدعم العربية والإنجليزية، ويعمل على الكمبيوتر والآيفون.
