# Ngjyhja · logoja (versioni me vijë)

Bërë më 29 nëntor 2026. Të gjitha format janë vizatuar për këtë aplikacion; nuk ka pjesë të marra nga logo të tjera.

## Çfarë ka në këtë dosje

| Dosja | Skedari | Për çfarë |
|---|---|---|
| `svg/` | `ikona-e-plote.svg` | Logoja e plotë, me hollësi. Madhësi të mëdha dhe ekrani i hapjes. |
| `svg/` | `ikona-e-vogel.svg` | Ikona: vijë më e trashë, pa hollësi. Kudo nën 96 pikselë. |
| `svg/` | `figura-pa-sfond-per-sfond-te-erret.svg`, `…-te-celet.svg` | Vetëm figura, pa katrorin blu. |
| `svg/` | `njengjyreshe-e-erret.svg`, `njengjyreshe-e-celet.svg` | Një ngjyrë e vetme; pikat janë vrima. |
| `svg/` | `njoftim.svg` | Versioni me tri vrima, për 24 pikselë. |
| `svg/` | `emri.svg`, `logo-me-emer-…svg` | Emri si forma, dhe logoja bashkë me emrin. |
| `ios/` | `icon-1024.png` | Ikona për App Store dhe iPhone (katrore, pa tejdukshmëri; qoshet i rrumbullakon telefoni). |
| `android/` | `adaptive-foreground.png`, `adaptive-background.png`, `adaptive-monochrome.png` | Tri shtresat e ikonës së Android. Figura rri brenda 60% të mesit. |
| `android/` | `play-512.png`, `notification-96.png` | Ikona për Google Play dhe shenja e njoftimit (e bardhë, pa sfond). |
| `expo/` | `icon.png`, `adaptive-icon.png`, `adaptive-monochrome.png`, `splash-icon.png`, `favicon.png` | Emrat që pret Expo. |
| `hapja/` | `ekrani-i-hapjes-1284x2778.png` | Pamje e ekranit të hapjes, për ta parë. Aplikacioni e ndërton vetë nga `splash-icon.png`. |
| `emri-dhe-logoja/` | dy PNG | Logoja me emrin, pa sfond, për dokumente. |

## Për Expo (app.json)

```json
{
  "expo": {
    "name": "Ngjyhja",
    "icon": "./assets/icon.png",
    "splash": { "image": "./assets/splash-icon.png", "resizeMode": "contain", "backgroundColor": "#10152b" },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "monochromeImage": "./assets/adaptive-monochrome.png",
        "backgroundColor": "#10152b"
      }
    },
    "web": { "favicon": "./assets/favicon.png" }
  }
}
```

Këta emra fushash janë nga njohuria e përgjithshme për Expo dhe nuk janë provuar në një ndërtim. Faza 0 i verifikon.

## Ngjyrat

| Emri | Vlera |
|---|---|
| Nata lart | `#1b2347` |
| Nata poshtë | `#090c1b` |
| Sfondi i njëtrajtshëm (kur s'lejohet kalim ngjyrash) | `#10152b` |
| Vija | `#e8ecff` |
| Koka | `#8ea2ff` |
| Zemra | `#ff8fa6` |
| Barku | `#ffc061` |
| Duart | `#6fd08c` |
| Horizonti | `#f2a877` |
| Letra | `#f4efe6` |
| E errëta e njëngjyrëshes | `#1c2133` |

## Shkronjat

Emri «Ngjyhja» është në EB Garamond (licencë SIL Open Font License 1.1), i kthyer në forma, prandaj nuk kërkon shkronjën e instaluar. Rreshti «lexo dhe mbaj» në skedarët SVG është tekst i zakonshëm (Manrope, me zëvendësim Helvetica ose Arial); në PNG-të e kësaj dosjeje ka dalë me shkronjën zëvendësuese.

## Rregulla

1. Hapësirë e lirë rreth logos sa koka e figurës.
2. Nën 96 pikselë përdoret ikona e vogël; nën 48, ikona e vogël ose njoftimi; kurrë nën 24.
3. Katër pikat nuk ndërrojnë vend as ngjyrë: blu te koka, rozë te zemra, qelibar te barku, e gjelbër te duart.
4. Mbi foto ose sfonde me ngjyra përdoret njëngjyrëshja.

Prodhuar nga Claude (AI); rishikohet nga Andi
