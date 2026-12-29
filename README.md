# Virtualna novogodišnja trka Tuzla 2026/2027

**Iz Tuzle, pokret za cijeli svijet.**

Zvanična web-platforma prvog izdanja Virtualne novogodišnje trke Tuzla povezuje učesnike kroz sportske aktivnosti, zajednički kilometarski cilj i digitalna priznanja. Aktivnosti se obavljaju na lokaciji koju učesnik sam izabere, a rezultat se prijavljuje putem platforme uz dokaz ostvarene udaljenosti.

[**Otvori web-stranicu događaja**](https://virtualna-novogodisnja-trka.vercel.app/) · [**GitHub repozitorij**](https://github.com/MaidCorbic/virtualna-novogodisnja-trka) · [**Administratorski panel**](https://virtualna-novogodisnja-trka.vercel.app/admin.html)

---

## Sadržaj

- [O događaju](#o-događaju)
- [Ključne informacije](#ključne-informacije)
- [Termini i pravila](#termini-i-pravila)
- [Aktivnosti i verifikacija](#aktivnosti-i-verifikacija)
- [Šta platforma nudi](#šta-platforma-nudi)
- [Administratorski panel](#administratorski-panel)
- [Tehnička arhitektura](#tehnička-arhitektura)
- [Supabase i serverska logika](#supabase-i-serverska-logika)
- [Sigurnost i privatnost](#sigurnost-i-privatnost)
- [Automatizacije i e-mail](#automatizacije-i-e-mail)
- [Lokalno pokretanje](#lokalno-pokretanje)
- [Konfiguracija i tajne](#konfiguracija-i-tajne)
- [Objava, provjere i održavanje](#objava-provjere-i-održavanje)
- [Organizator](#organizator)

## O događaju

Virtualna novogodišnja trka je sportski događaj u kojem učesnici ne moraju biti na istoj lokaciji niti trčati u isto vrijeme. Svako bira aktivnost, mjesto i tempo koji mu odgovaraju, a ostvarene kilometre prijavljuje na web-platformi.

Platforma objedinjuje prijave, evidenciju aktivnosti, provjeru dokaza, javne rezultate i zajednički cilj. U javne statistike ulaze samo aktivnosti koje su prošle administratorsku provjeru.

## Ključne informacije

| Stavka | Informacija |
|---|---|
| Događaj | Virtualna novogodišnja trka Tuzla |
| Izdanje | 2026/2027 – prvo izdanje |
| Organizator | Maid Čorbić |
| Sjedište organizacije | Tuzla, Bosna i Hercegovina |
| Učešće | Besplatno |
| Dobna granica | 18+ |
| Minimalni zbir | 4 km |
| Prijave | 1. decembar 2026. – 15. januar 2027. |
| Aktivnosti | 15. decembar 2026. – 15. januar 2027. |
| Vremenska zona | Europe/Sarajevo |

## Termini i pravila

### Periodi aktivnosti

Događaj koristi dva perioda evidentiranja aktivnosti, određena datumom prijave:

| Grupa | Period prijave | Period za aktivnosti |
|---|---|---|
| Glavni period | Do 3. januara 2027. | 15. decembar 2026. – 3. januar 2027. |
| Produženi period | Od 4. januara 2027. | 4. januar – 15. januar 2027. |

Za ispunjenje osnovnog uslova potrebno je ostvariti najmanje **4 km ukupno** u periodu koji važi za datum prijave. Udaljenost se može ostvariti jednom aktivnošću ili sabiranjem više prihvaćenih aktivnosti.

Registracija je besplatna. Učešće je namijenjeno punoljetnim osobama (18+), uz samopotvrdu punoljetnosti u prijavnom obrascu.

> Rokovi, status prijave i prihvatljivost aktivnosti provjeravaju se i na serverskoj strani. Za učesnike su mjerodavna važeća pravila objavljena na zvaničnoj stranici događaja.

## Aktivnosti i verifikacija

Platforma podržava prijavu sportskih aktivnosti kao što su:

- trčanje;
- hodanje;
- planinarenje;
- biciklizam;
- plivanje;
- druge aktivnosti za koje je moguće dostaviti vjerodostojan dokaz udaljenosti.

Svaka aktivnost prijavljuje se zasebno. Dokaz treba jasno prikazivati datum i ostvarenu udaljenost. Aktivnosti čekaju administratorsku provjeru. Samo odobrene aktivnosti ulaze u zbir kilometara, javni poredak i relevantne statistike.

## Šta platforma nudi

### Javna web-stranica

- Responzivan prikaz za telefone, tablete i računare.
- Bosanski, engleski i njemački jezik.
- Svijetla i tamna tema.
- Mobilna navigacija.
- Informacije o događaju, pravilima, rokovima i kalendaru.
- Lokalni datum i digitalni sat za vremensku zonu Europe/Sarajevo.
- Prikaz temperature i kvaliteta zraka za Tuzlu kada je servis podataka dostupan.
- Zimski vizuelni identitet, animacije i galerijski sadržaji.

### Registracija i učesnički prostor

- Online registracija učesnika.
- Provjera statusa prijave.
- Privatni pristup učesničkim podacima putem koda učesnika i pristupnog tokena.
- Prijava aktivnosti i slanje dokaza.
- Pregled historije aktivnosti i ostvarenog napretka.
- Bedževi za kilometarske pragove, kontinuitet, broj aktivnosti i raznovrsnost sportova.
- Pregled statusa i verifikacije finisher priznanja.

### Zajednica i javni rezultati

- Javni poredak zasnovan na odobrenim aktivnostima.
- Mogućnost izbora načina sortiranja.
- Prikaz imena uz odgovarajuću saglasnost; bez saglasnosti se koristi pseudonim.
- Zajednički kilometarski cilj kojim se upravlja iz administratorskog panela.
- Zbirni prikaz kilometara i broja odobrenih učesnika.
- Mapa zbirnih podataka po državama, bez prikaza lokacija pojedinaca.
- Zid finishera za izdata i neponištena priznanja.
- Sportski kalendar dobrovoljnih izazova.
- Kartica rezultata za dijeljenje u formatima Instagram Story (9:16) i feed (4:5), uz izvoz PNG-a kada ga preglednik podržava.

Dnevni izazovi su dobrovoljni i ne mijenjaju osnovni uslov od 4 km.

## Administratorski panel

[**Otvori administratorski panel**](https://virtualna-novogodisnja-trka.vercel.app/admin.html)

Pristup je ograničen na postojeće Supabase Auth korisnike koji imaju odgovarajuće ovlaštenje u tabeli `public.event_admins`.

Panel obuhvata:

- pregled, filtriranje i obradu registracija;
- odobravanje i odbijanje prijava;
- pregled prijavljenih aktivnosti i dostavljenih dokaza;
- odobravanje i odbijanje aktivnosti;
- generisanje vremenski ograničenih linkova za privatne dokaze;
- pregled profila učesnika i historije aktivnosti;
- analitiku prijava, aktivnosti i ostvarenih kilometara;
- upravljanje zajedničkim kilometarskim ciljem;
- upravljanje diplomama i finisher statusom;
- pregled i obradu kontakt-poruka;
- administratorsku kontrolnu listu događaja;
- audit evidenciju administratorskih radnji;
- CSV i izvještaje za završnu obradu događaja;
- provjere dostupnosti ključnih tabela i RPC funkcija.

Podaci se učitavaju stranicu po stranicu. Agregatne statistike računaju se na serverskoj strani, a izvoz kompletnih rezultata pokreće se na zahtjev ovlaštenog administratora.

## Tehnička arhitektura

Projekat je implementiran kao web-aplikacija bez klasičnog frontend frameworka.

| Tehnologija | Uloga |
|---|---|
| HTML5 | Struktura stranica i sadržaj |
| CSS3 | Responzivni raspored, teme, animacije i vizuelni identitet |
| JavaScript | Interakcije, validacije, lokalizacija i komunikacija sa servisima |
| Supabase | PostgreSQL, autentifikacija, RLS, Storage, RPC i Edge Functions |
| GitHub Actions | Automatizovane provjere i zakazani poslovi |
| Resend | Transakcijska e-mail dostava |
| Vercel / GitHub Pages | Hosting, zavisno od aktivne konfiguracije |

## Supabase i serverska logika

Supabase je serverska osnova platforme: čuva podatke, upravlja pristupom i izvršava provjere koje ne smiju zavisiti samo od koda u pregledniku.

### Registracije i aktivnosti

- Registracija se obrađuje kroz serversku funkciju `register_participant`.
- Serverska logika provjerava datume prijave.
- Slanje aktivnosti provjerava period događaja i rok koji važi prema datumu registracije.
- Minimalni zbir računa se iz prihvaćenih aktivnosti.
- Aktivnosti ne ulaze u javne rezultate dok ih administrator ne odobri.

### Javne statistike i RPC

Javni prikazi koriste namjenske RPC funkcije koje vraćaju odobrene ili agregatne podatke. Administratorske RPC funkcije provjeravaju administratorsku ulogu i koriste ograničene privilegije. Nepotrebni javni endpointi nisu dostupni anonimnim i prijavljenim korisnicima.

### Kontakt-poruke

Kontakt-forma i prijava problema koriste Supabase Edge Function `submit-contact-message`. Funkcija provjerava unos i saglasnost, ograničava učestalost slanja i pohranjuje poruke u privatnu tabelu `contact_messages`. Opcionalni screenshot prijave problema čuva se u privatnom Storage bucketu. Poruke su dostupne kroz zaštićeni administratorski panel.

### Migracije baze

SQL migracije nalaze se u direktoriju:

```text
supabase/migrations/
```

Prilikom postavljanja nove Supabase instance migracije treba pregledati i primijeniti redoslijedom, prije uključivanja funkcionalnosti koje zavise od njih. Na postojećoj produkcijskoj bazi prvo provjeriti koje su migracije već primijenjene; ne izvršavati ih naslijepo ponovo.

## Sigurnost i privatnost

- Privatni profili i historija aktivnosti dostupni su samo kroz odgovarajući učesnički pristupni tok.
- Pristupni tokeni učesnika ne prikazuju se u administratorskom panelu i ne smiju se izvoziti u javne izvještaje.
- Privatni dokazi čuvaju se u zaštićenom Storage prostoru.
- Javni poredak prikazuje ime samo uz saglasnost učesnika; u suprotnom koristi pseudonim.
- Javni statistički prikazi koriste zbirne podatke.
- Administratorske tabele zaštićene su RLS politikama.
- Administratorske radnje evidentiraju se kroz audit mehanizam.
- Operativni JSON izvoz može sadržavati lične podatke i mora se čuvati kao povjerljiv dokument.
- Tajne i ključevi ne smiju se unositi u frontend, javne fajlove ili Git repozitorij.

Redovno treba provjeravati Supabase Security Advisor, backup, retention politiku i obaveze u vezi s privatnošću i zaštitom podataka.

## Automatizacije i e-mail

Repozitorij sadrži GitHub Actions workflowe za automatizovane provjere i zakazane poslove.

### Dnevno čišćenje podataka

Workflow `Daily data-retention cleanup` poziva Edge Function `cleanup-retention` jednom dnevno u **03:17 UTC**.

Potrebne GitHub Actions tajne:

- `CRON_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `EVENT_END_AT`

### Red transakcijskih e-mailova

Workflow `Transactional email queue` poziva `send-admin-emails` svakih **15 minuta**.

Potrebne tajne:

- `CRON_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`

Adresa `RESEND_FROM_EMAIL` mora pripadati domeni verificiranoj u Resend. Funkcija prihvata samo autorizovane POST zahtjeve. Ako potrebne tajne nisu podešene, poruke ostaju u redu i ne šalju se.

## Lokalno pokretanje

### Preduslovi

- Git
- moderan web-preglednik
- lokalni HTTP server za pregled statičke aplikacije
- Supabase konfiguracija za funkcionalnosti koje koriste backend

### Koraci

1. Kloniraj repozitorij:

   ```bash
   git clone https://github.com/MaidCorbic/virtualna-novogodisnja-trka.git
   cd virtualna-novogodisnja-trka
   ```

2. Pokreni lokalni statički HTTP server ili otvori `index.html` u pregledniku.
3. Za funkcije koje zavise od Supabasea postavi odgovarajuću konfiguraciju i servise prema postojećem kodu.
4. Administratorske funkcije koristi isključivo preko naloga koji je već registrovan i ovlašten u Supabase bazi.

> Direktno otvaranje HTML fajla omogućava pregled dijela interfejsa, ali ne garantuje rad autentifikacije, baze, Storage-a, RPC funkcija, Edge Functions ili e-mail dostave.

## Konfiguracija i tajne

Tajne za produkciju postavljaju se u odgovarajućem okruženju servisa, a ne u javne JavaScript ili HTML fajlove.

Prije promjene konfiguracije provjeriti:

- Supabase URL i javni anon/publishable ključ koji se koristi na klijentu;
- serverske ključeve u zaštićenom okruženju;
- RLS politike i administratorska ovlaštenja;
- GitHub Actions secrets za zakazane workflowe;
- Resend API ključ i verificiranu adresu pošiljaoca;
- URL produkcijske stranice i konfiguraciju hosting servisa.

**Nikada ne commitati** `service_role` ključ, `CRON_SECRET`, Resend API ključ, pristupne tokene ili druge privatne podatke. Ako tajna dospije u repozitorij ili logove, potrebno ju je opozvati i zamijeniti.

## Objava, provjere i održavanje

- **Produkcijska stranica:** [virtualna-novogodisnja-trka.vercel.app](https://virtualna-novogodisnja-trka.vercel.app/)
- **Izvorni kod:** [MaidCorbic/virtualna-novogodisnja-trka](https://github.com/MaidCorbic/virtualna-novogodisnja-trka)
- **Administracija:** [admin.html](https://virtualna-novogodisnja-trka.vercel.app/admin.html)
- **Kontrolna lista:** [PRELAUNCH_CHECKLIST.md](./PRELAUNCH_CHECKLIST.md)
- **Social preview:** [assets/social-preview.svg](./assets/social-preview.svg)

Prije objave promjena provjeriti:

1. Mobilni i desktop prikaz.
2. Navigaciju, jezike i teme.
3. Registraciju i provjeru statusa učesnika.
4. Prijavu aktivnosti i dostavljanje dokaza.
5. Administratorsko odobravanje i odbijanje aktivnosti.
6. Javni poredak, statistiku i finisher prikaz.
7. Privatnost podataka i pristupne dozvole.
8. Supabase funkcije, RLS i Storage.
9. GitHub Actions workflowe i e-mail red.
10. Produkcijski deployment i logove.

Nakon commita provjeriti status deploymenta na aktivnom hosting servisu. GitHub commit sam po sebi ne znači da je nova verzija već objavljena na javnoj stranici.

## Organizator

**Maid Čorbić**  
Tuzla, Bosna i Hercegovina

Za aktuelne informacije o pravilima, rokovima i načinu učešća koristiti zvaničnu web-stranicu događaja.

---

*Virtualna novogodišnja trka Tuzla 2026/2027 — Iz Tuzle, pokret za cijeli svijet.*
