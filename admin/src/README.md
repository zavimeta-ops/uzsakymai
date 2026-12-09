# Administravimo programos šaltinis

`admin/index.html` **nekeičiamas ranka** – jis surenkamas iš šių dalių:

```
node tools/build.js          # surinkti admin/index.html ir patikrinti sintaksę
node tools/build.js --check  # patikrinti, ar index.html atitinka src
```

Veikiant programai viskas tebėra vienas failas (vienas `<script>`), todėl dalys gali naudoti viena kitos funkcijas.
Dalys skirtos tam, kad keičiant vieną sritį būtų liečiamas tik jos failas.

| Failas | Kas jame |
|---|---|
| 00-pradzia.html | HTML antraštė, stiliai, puslapio karkasas |
| 01-pagrindas.js | Duomenų modelis, migracijos, pagalbinės funkcijos, dialogai |
| 02-planas.js | Technikų krūvis, kalendorius, mėnesio planas, pinigų srauto prognozė |
| 03-uzsakymai.js | Užsakymai, etapai, technikų suvestinė |
| 04-saskaitos.js | Sąskaitų išrašymas, sąskaitos be darbų, archyvas, darbų bazė, klinikų taisyklės |
| 05-formos-klientai.js | Užsakymo forma, klientai, kainynas, gamyboje, darbuotojų atlyginimai, mėnesio ataskaitos |
| 06-finansai.js | Pajamos pagal dalis, susiejimas su banku, Patikra, dalių balansas, dividendai, 300 000 € riba, grynieji |
| 07-bankas.js | Banko išrašai ir taisyklės, kuras, Telia, išlaidų ataskaitos |
| 08-tiekejai.js | Tiekėjų sąskaitos (mokėtinos) |
| 09-debesis.js | Firebase: prisijungimas, sinchronizavimas |
| 10-nustatymai.js | Nustatymai, atsarginės kopijos, meniu, paleidimas |
| 99-pabaiga.html | Firebase bibliotekų įkėlimas |

Versija (`ADMV`) – `07-bankas.js`. Ją reikia padidinti prie kiekvieno įkėlimo, kad atidaryti langai pasiūlytų atsinaujinti.
