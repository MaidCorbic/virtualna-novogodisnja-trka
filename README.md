# Virtualna novogodišnja trka Tuzla 2026/2027

Zvanična web-platforma prvog izdanja Virtualne novogodišnje trke u Tuzli.

> **Iz Tuzle, pokret za cijeli svijet.**

Projekat povezuje učesnike kroz virtualne sportske aktivnosti, zajednički kilometarski cilj, javni poredak, bedževe i digitalna priznanja. Učesnici aktivnosti obavljaju na lokaciji koju sami izaberu, a rezultate prijavljuju putem web-stranice uz odgovarajući dokaz udaljenosti.

---

## Sadržaj

- [Osnovne informacije](#osnovne-informacije)
- [Periodi i pravila učešća](#periodi-i-pravila-učešća)
- [Aktivnosti i dokazivanje](#aktivnosti-i-dokazivanje)
- [Funkcionalnosti web-platforme](#funkcionalnosti-web-platforme)
- [Administratorski panel](#administratorski-panel)
- [Tehnologije](#tehnologije)
- [Supabase i serverska logika](#supabase-i-serverska-logika)
- [Sigurnost i privatnost](#sigurnost-i-privatnost)
- [Automatizacije i e-mail](#automatizacije-i-e-mail)
- [Lokalno pokretanje](#lokalno-pokretanje)
- [Objava i održavanje](#objava-i-održavanje)
- [Organizator i kontakt](#organizator-i-kontakt)

## Osnovne informacije

| Stavka | Informacija |
|---|---|
| Događaj | Virtualna novogodišnja trka Tuzla |
| Izdanje | Prvo izdanje, 2026/2027 |
| Organizator | Maid Čorbić |
| Lokacija organizatora | Tuzla, Bosna i Hercegovina |
| Kotizacija | Besplatno |
| Minimalni zbir | 4 km |
| Dobna granica | 18+ |
| Period prijava | 1. decembar 2026. – 15. januar 2027. |
| Period aktivnosti | 15. decembar 2026. – 15. januar 2027. |

Svi datumi i rokovi računaju se prema pravilima događaja i serverskim provjerama. Informacije objavljene na web-stranici predstavljaju mjerodavan izvor za učesnike.

## Periodi i pravila učešća

Događaj ima dva perioda za evidentiranje aktivnosti:

1. **Glavni period: 15.12.2026. – 03.01.2027.** Namijenjen je učesnicima koji se prijave najkasnije 03.01.2027.
2. **Produženi period: 04.01.2027. – 15.01.2027.** Namijenjen je učesnicima koji se prijave od 04.01.2027.

Za ispunjenje osnovnog uslova potrebno je ostvariti najmanje **4 km ukupno** u periodu koji važi za datum prijave. Kilometri se mogu ostvariti jednom aktivnošću ili sabiranjem više prihvaćenih aktivnosti.

Registracija je besplatna. Učešće je namijenjeno punoljetnim osobama (18+); obrazac traži samopotvrdu punoljetnosti.

## Aktivnosti i dokazivanje

Prihvatljive aktivnosti uključuju:

- trčanje;
- hodanje;
- planinarenje;
- biciklizam;
- plivanje;
- druge sportske aktivnosti za koje je moguće dostaviti vjerodostojan dokaz udaljenosti.

Svaka aktivnost prijavljuje se zasebno. Dokaz treba jasno prikazivati datum i ostvarenu udaljenost. Prijavljene aktivnosti prolaze administratorsku provjeru; u zbir i javnu statistiku ulaze samo odobrene aktivnosti.

## Funkcionalnosti web-platforme

### Javna web-stranica

- Responzivni prikaz za mobilne telefone, tablete i računare.
- Bosanski, engleski i njemački jezik.
- Svijetla i tamna tema.
- Navigacija prilagođena mobilnim uređajima.
- Informacije o događaju, pravilima, rokovima i kalendaru.
- Lokalni datum i digitalni sat za vremensku zonu Europe/Sarajevo.
- Prikaz temperature i kvaliteta zraka za Tuzlu kada je servis podataka dostupan.
- Uvodni zimski ekran, vizuelni efekti i galerijski sadržaji.

### Registracija i učesnički prostor

- Online prijava učesnika.
- Provjera statusa prijave.
- Privatni pristup učesničkim podacima putem koda učesnika i pristupnog tokena.
- Prijava aktivnosti i dostavljanje dokaza.
- Pregled historije aktivnosti i napretka.
- Bedževi za kilometarske pragove, kontinuitet, broj aktivnosti i raznovrsnost sportova.
- Status i verifikacija finisher priznanja.

### Zajednica i javni rezultati

- Javni poredak zasnovan na odobrenim aktivnostima i učesnicima.
- Mogućnost izbora načina sortiranja poretka.
- Javni prikaz imena samo uz odgovarajuću saglasnost; u suprotnom se koristi pseudonim.
- Zajednički kilometarski cilj, čija se vrijednost može mijenjati iz administratorskog panela.
- Javni prikaz zbirnih kilometara i broja odobrenih učesnika.
- Mapa zbirnih podataka po državama, bez prikaza lokacija pojedinaca.
- Zid finishera za izdata i neponištena priznanja.
- Sportski kalendar dobrovoljnih izazova.
- Kartica rezultata za dijeljenje u formatima Instagram Story (9:16) i feed (4:5), uz izvoz PNG-a kada preglednik podržava generisanje.

Dnevni izazovi su dobrovoljni i ne mijenjaju osnovni uslov od 4 km.

## Administratorski panel

Administratorski panel nalazi se na:

[Otvori administratorski panel](https://virtualna-novogodisnja-trka.vercel.app/admin.html)

Pristup je ograničen na postojeće Supabase Auth korisnike koji imaju odgovarajuće ovlaštenje u tabeli `public.event_admins`.

Panel podržava:

- pregled, filtriranje i obradu registracija;
- odobravanje i odbijanje prijava;
- pregled prijavljenih aktivnosti i dokaza;
- odobravanje ili odbijanje aktivnosti;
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

Podaci se učitavaju stranicu po stranicu, a agregatne statistike računaju se na serveru. Izvoz kompletnih rezultata pokreće se na zahtjev ovlaštenog administratora.

## Tehnologije

Projekat je razvijen kao web-aplikacija bez klasičnog frontend frameworka.

- **HTML5** – struktura stranica i sadržaj.
- **CSS3** – responzivni raspored, teme, animacije i vizuelni identitet.
- **JavaScript** – interakcije, validacije, lokalizacija i komunikacija sa servisima.
- **Supabase** – PostgreSQL baza, autentifikacija, Row Level Security, Storage, RPC i Edge Functions.
- **GitHub Actions** – automatizovani testovi i zakazani poslovi.
- **Resend** – transakcijska e-mail dostava kada su potrebni ključevi i domen pravilno podešeni.
- **Vercel / GitHub Pages** – objava web-stranice, zavisno od aktivne konfiguracije projekta.

## Supabase i serverska logika

Supabase obavlja serverske provjere i čuva podatke platforme.

### Registracije i aktivnosti

- Registracija se obrađuje kroz serversku funkciju `register_participant`.
- Serverska logika provjerava datume prijave.
- Slanje aktivnosti provjerava period događaja i odgovarajući rok prema datumu registracije.
- Minimalna udaljenost računa se iz prihvaćenih aktivnosti.
- Aktivnosti se ne računaju u javne rezultate dok ih administrator ne odobri.

### Javne statistike i RPC funkcije

Javni prikazi koriste namjenske RPC funkcije koje vraćaju agregatne ili odobrene podatke. Administratorske RPC funkcije provjeravaju administratorsku ulogu i koriste ograničene privilegije. Neaktivni ili nepotrebni javni endpointi zatvoreni su za anonimne i prijavljene korisnike.

### Kontakt-poruke

Kontakt-forma i prijava problema koriste Supabase Edge Function `submit-contact-message`. Funkcija provjerava unos i saglasnost, ograničava učestalost slanja i pohranjuje poruke u privatnu tabelu `contact_messages`. Opcionalni screenshot prijave problema pohranjuje se u privatni Storage bucket. Poruke su dostupne kroz zaštićeni administratorski panel.

### Migracije baze

SQL migracije nalaze se u direktoriju:

`supabase/migrations/`

Prilikom postavljanja nove Supabase instance potrebno je pregledati i primijeniti migracije redoslijedom prije uključivanja funkcionalnosti koje zavise od njih. Postojeća produkcijska baza već može sadržavati primijenjene migracije; prije ponovnog izvršavanja provjeriti stanje baze.

## Sigurnost i privatnost

- Privatni profili i historija aktivnosti dostupni su kroz odgovarajući učesnički pristupni tok.
- Pristupni tokeni učesnika ne prikazuju se u administratorskom panelu i ne smiju se izvoziti u javne izvještaje.
- Privatni dokazi čuvaju se u zaštićenom Storage prostoru.
- Javni poredak prikazuje ime samo uz saglasnost učesnika; u suprotnom koristi pseudonim.
- Javni statistički prikazi koriste zbirne podatke.
- Administratorske tabele imaju RLS politike.
- Administratorske radnje evidentiraju se kroz audit mehanizam.
- Operativni JSON izvoz može sadržavati lične podatke i mora se čuvati kao povjerljiv dokument.
- Tajne i ključevi ne smiju se unositi u frontend, javne fajlove ili Git repozitorij.

Dostupnost funkcionalnosti u aplikaciji nije zamjena za redovnu provjeru Supabase Security Advisora, backup-a, retention politike i zakonskih obaveza u vezi s privatnošću.

## Automatizacije i e-mail

Repozitorij sadrži GitHub Actions workflowe za automatizovane provjere i zakazane poslove.

### Čišćenje podataka

Workflow `Daily data-retention cleanup` poziva Edge Function `cleanup-retention` jednom dnevno u 03:17 UTC. Potrebne su odgovarajuće tajne u GitHub Actions i Supabase:

- `CRON_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `EVENT_END_AT`

### Red transakcijskih e-mailova

Workflow `Transactional email queue` poziva `send-admin-emails` svakih 15 minuta. Za stvarnu dostavu potrebno je podesiti:

- `CRON_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`

`RESEND_FROM_EMAIL` mora biti adresa na domeni verificiranoj u Resend. Funkcija prihvata samo autorizovane POST zahtjeve. Ako potrebne tajne nisu podešene, poruke ostaju u redu i ne šalju se.

## Lokalno pokretanje

1. Kloniraj repozitorij:

   ```bash
   git clone https://github.com/MaidCorbic/virtualna-novogodisnja-trka.git
   cd virtualna-novogodisnja-trka
   ```

2. Otvori `index.html` u pregledniku ili pokreni lokalni statički HTTP server.
3. Za funkcionalnosti povezane sa Supabaseom podesi odgovarajuću konfiguraciju i servise prema postojećem kodu.
4. Za administratorske funkcije koristi isključivo nalog koji je već registrovan i ovlašten u Supabase bazi.

Samo otvaranje HTML fajla lokalno omogućava pregled statičkog interfejsa, ali ne garantuje rad serverskih funkcija, autentifikacije, baze, Storage-a ili e-mail dostave.

## Objava i održavanje

- Izvorni kod: [GitHub repozitorij](https://github.com/MaidCorbic/virtualna-novogodisnja-trka)
- Produkcijska adresa navedena u konfiguraciji projekta: [virtualna-novogodisnja-trka.vercel.app](https://virtualna-novogodisnja-trka.vercel.app/)
- Kontrolna lista: [PRELAUNCH_CHECKLIST.md](./PRELAUNCH_CHECKLIST.md)
- Social preview: [assets/social-preview.svg](./assets/social-preview.svg)

Prije objave promjena provjeriti mobilni i desktop prikaz, registraciju, prijavu aktivnosti, status učesnika, javni poredak, administratorski pristup i serverske provjere. Nakon commita provjeriti status deploymenta na aktivnom hosting servisu; GitHub commit sam po sebi ne znači da je nova verzija već objavljena na javnoj stranici.

## Organizator i kontakt

**Maid Čorbić**  
Tuzla, Bosna i Hercegovina

Za aktuelne informacije o pravilima, rokovima i načinu učešća koristiti zvaničnu web-stranicu događaja.
