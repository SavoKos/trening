# Trening

Web aplikacija za iPhone za plan treninga gornjeg dijela tijela u 4 dana (Dan 1–4, bez vezivanja za dane u sedmici).

- upis kilograma i ponavljanja za svaki set, uz prikaz šta je urađeno prošli put
- tajmer za odmor, sa opcionim alarmom preko iOS prečice (Shortcuts) kad je telefon zaključan
- napredak po vježbi, kalendar treninga i istorija

Instalacija: otvori stranicu u Safariju na iPhoneu, pa **Share → Add to Home Screen**.

Podaci se čuvaju samo na telefonu. Kopija se pravi u Podešavanjima aplikacije.

Obavještenje kad istekne odmor (i kad si u drugoj aplikaciji) šalje mali server u `push/` (Cloudflare Workers, besplatni plan). Server zna samo adresu za obavještenja i vrijeme, ne i treninge. Postavljanje: u `push/` pokreni `npm install`, `npx wrangler login`, `npx wrangler secret put VAPID_PRIVATE` i `npx wrangler deploy`.
