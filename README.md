# Trening

Web aplikacija za iPhone za plan treninga gornjeg dijela tijela u 4 dana (Dan 1–4, bez vezivanja za dane u sedmici).

- upis kilograma i ponavljanja za svaki set, uz prikaz šta je urađeno prošli put
- tajmer za odmor, sa obavještenjem kad istekne i kad je telefon zaključan
- prijedlog težine: veća kad prvi set dođe do vrha raspona, a ostali su blizu; kod lakih bučica prvo više ponavljanja; manja kad prvi set dva puta zaredom padne ispod raspona
- dugmad − i + ispod seta koji je na redu, za upis bez tastature
- napredak po vježbi (grafikon sa prosjekom zadnja 3 treninga, najviše ponavljanja po težini), kalendar treninga i istorija
- setovi po mišiću za sedmicu, gdje pomoćni mišić dobija pola seta
- dodatni set mimo plana, bilješka uz trening, ciljevi po vježbi sa procjenom kad ćeš ih dostići
- plan se mijenja u aplikaciji: setovi, ponavljanja, redoslijed, dodavanje i uklanjanje vježbi

Instalacija: otvori stranicu u Safariju na iPhoneu, pa **Share → Add to Home Screen**.

Podaci se čuvaju samo na telefonu. Kopija se pravi u Podešavanjima aplikacije.

Obavještenja (kad istekne odmor, i nedjeljom u 20 h sedmični izvještaj) šalje mali server u `push/` (Cloudflare Workers, besplatni plan). Server ne vidi treninge: zna adresu za obavještenja, vrijeme i tekst obavještenja koje treba poslati (npr. „Sljedeći: Bench press, 2. set“ ili „4 od 4 treninga · 69 setova · 3 nova rekorda“), dok ga ne pošalje. Postavljanje: u `push/` pokreni `npm install`, `npx wrangler login`, `npx wrangler secret put VAPID_PRIVATE` i `npx wrangler deploy`.
