# abko.com.tr

ABKO İç ve Dış Ticaret Ltd. Şti. kurumsal web sitesi. ABKO, İtalyan saç bakım markası Davines'in Türkiye distribütörüdür.

Canlı: https://www.abko.com.tr

## Yapı

Site düz HTML, CSS ve JavaScript'ten oluşur; çalışmak için bir framework gerekmez.

```
src/pages/      Sayfaların içerik parçaları (her dosya bir sayfa)
build.mjs       Ortak üst menü ve alt bilgiyi ekleyip kök dizine .html dosyalarını üretir
css/            Stil dosyaları (site.css, fonts.css)
js/site.js      Etkileşimler ve animasyonlar
js/vendor/      GSAP, ScrollTrigger, Lenis
fonts/          Instrument Sans, Instrument Serif, Jost (woff2)
images/         Görseller; images/t/ altında küçük WebP kopyalar
```

## Çalıştırma

Sayfaları üretmek için (Node.js gerekir):

```
node build.mjs
```

Yeni görsel eklendiğinde küçük kopyaları ve boyut listesini yenilemek için (Python ve Pillow gerekir):

```
python src/thumbs.py
```

Yerel önizleme için herhangi bir statik sunucu yeterlidir, örneğin:

```
npx serve .
```

## Yayın

Site Vercel üzerinden yayınlanır. Adres yönlendirmeleri ve önbellek ayarları `vercel.json` dosyasındadır.

```
vercel deploy          # önizleme
vercel deploy --prod   # canlı
```
