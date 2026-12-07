# Prva virtualna novogodišnja trka u Tuzli

Zvanična informativna stranica prvog izdanja virtualne novogodišnje trke u Tuzli (2026/2027).

**Poruka događaja:** Iz Tuzle, pokret za cijeli svijet.

## Osnovne informacije

- **Registracija:** 1. decembar 2026. – 15. januar 2027.
- **Glavni period aktivnosti:** 15. decembar 2026. – 3. januar 2027. za učesnike prijavljene najkasnije 3. januara.
- **Produženi period:** 4–15. januar 2027. za učesnike koji se prijave od 4. januara.
- **Minimum:** 4 km ukupno, ostvarivo jednom ili sabiranjem više prihvaćenih aktivnosti u odgovarajućem periodu.
- **Minimalna udaljenost:** 4 km.
- **Kotizacija:** besplatno.
- **Aktivnosti:** trčanje, hodanje, planinarenje, biciklizam, plivanje i druge prihvatljive aktivnosti uz vjerodostojan dokaz udaljenosti.
- **Dobna granica:** učešće je namijenjeno punoljetnim osobama (18+); obrazac i serverski endpoint zahtijevaju izričitu samopotvrdu punoljetnosti. To nije nezavisna provjera dobi, pa organizator treba odlučiti da li je dodatna provjera potrebna prije javnog otvaranja.

Tačni rokovi, pravila, način dokazivanja aktivnosti i informacije o privatnosti objavljeni su na web-stranici.

## Web-stranica

- [Objavljena stranica](https://maidcorbic.github.io/virtualna-novogodisnja-trka/)
- [GitHub repozitorij](https://github.com/MaidCorbic/virtualna-novogodisnja-trka)

## Tehnologije

Stranica je statički web-projekat izrađen pomoću:

- HTML5
- CSS3
- JavaScript (bez frameworka)
- SVG ilustracija i grafičkih elemenata

Podržani jezici su bosanski, engleski i njemački. Dostupni su svijetli i tamni prikaz, responzivna navigacija, uvodni zimski ekran i kontrolisani carousel fotografija.

## Struktura projekta

```text
.
├── assets/
│   ├── diploma.svg
│   ├── favicon.svg
│   ├── logo.svg
│   ├── medalja.svg
│   ├── panonika-winter-illustration.svg
│   └── tuzla-winter.svg
├── index.html
├── admin.html
├── admin.css
├── admin.js
├── style.css
├── script.js
├── i18n.js
├── registration.js
├── activity-submit.js
├── participant-status.js
├── supabase-client.js
├── visual-refinement.css
└── supabase/
    ├── functions/submit-activity/index.ts
    └── migrations/
```

## Lokalni pregled

1. Preuzmi ili kloniraj repozitorij.
2. Otvori `index.html` u pregledniku ili pokreni lokalni statički server.
3. Izmjene objavi na GitHub Pages kroz granu `main`.

## Status obrazaca

Registracije su otvorene od 01.12.2026. do 15.01.2027. Frontend obrazac je aktivan, a baza dodatno provjerava početni i završni datum u `register_participant`. Slanje aktivnosti automatski se otvara 15.12.2026. i zatvara 15.01.2027.; frontend i Edge Function provjeravaju isti period, uz glavni rok 15.12–03.01. za ranije prijavljene i produženi rok 04.01–15.01. za kasnije prijavljene. Ne uklanjati serverske datumske provjere.

Minimalnih 4 km predstavlja zbir prihvaćenih aktivnosti u periodu koji važi za datum registracije. Svaka aktivnost se šalje zasebno, a dokaz mora prikazivati datum i udaljenost.

## Predotvaranje prijava

- Kontrolna lista za završnu provjeru: [PRELAUNCH_CHECKLIST.md](./PRELAUNCH_CHECKLIST.md)
- Automatske desktop/mobile provjere pokreću se kroz GitHub Actions workflow **Website pre-launch smoke tests**.
- Brendirana slika za dijeljenje: [assets/social-preview.svg](./assets/social-preview.svg)
- Slanje aktivnosti ima serverski limit od 10 zahtjeva po IP adresi na sat i 5 aktivnosti po učesniku dnevno.
- GitHub Actions workflow `Daily data-retention cleanup` poziva `cleanup-retention` svaki dan u 03:17 UTC; zahtijeva `CRON_SECRET` u GitHub Actions i `CRON_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `EVENT_END_AT` u Supabase secrets.
- GitHub Actions workflow `Transactional email queue` poziva `send-admin-emails` svakih 15 minuta; zahtijeva isti `CRON_SECRET` u GitHub Actions i `CRON_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL` u Supabase secrets.
- Registracije su otvorene; slanje aktivnosti ostaje automatski zatvoreno do 15.12.2026. prema datumskoj provjeri.

## Kontakt-forma

Kontakt-forma i prijava problema šalju podatke na Supabase Edge Function `submit-contact-message`, koja provjerava unos i saglasnost, ograničava učestalost slanja i pohranjuje poruke u privatnu tabelu `contact_messages`. Opcionalni screenshot prijave problema pohranjuje se u privatni Storage bucket. Poruke se pregledaju kroz zaštićeni administratorski panel. Nema FormSubmit aktivacije.

## Organizator

Maid Čorbić · Tuzla, Bosna i Hercegovina


## Javna statistika

Brojači se učitavaju iz Supabase RPC funkcije `get_public_event_stats`. Prikazuju samo zbirni broj odobrenih učesnika i kilometre iz odobrenih aktivnosti; lični podaci nisu javno izloženi. Ako Supabase nije dostupan, stranica zadržava početni statički prikaz.

## Zajednički cilj, bedževi i dijeljenje rezultata

- Javni kilometarski cilj počinje na **5.000 km** i može ga promijeniti ovlašteni administrator u Admin panelu. Zbir se računa isključivo iz aktivnosti sa statusom `approved` i učesnika sa odobrenom prijavom.
- Javni prikaz cilja osvježava se automatski svakih 60 sekundi. Funkcija `get_public_community_goal()` vraća samo agregatne vrijednosti i postavke cilja.
- Učesnički panel dohvaća bedževe kroz `get_participant_badges(p_participant_code, p_access_token)`. Bedževi se računaju na serveru iz odobrenih aktivnosti; uključuju kilometarske pragove, kontinuitet, broj aktivnosti, raznovrsnost sportova, novogodišnju aktivnost i službeni finisher status.
- Kartica rezultata se generiše lokalno u pregledniku, bez slanja imena ili kilometraže trećoj strani. Dostupni su formati Instagram Story (9:16) i feed objava (4:5), preuzimanje PNG-a i izvorno dijeljenje fajla kada ga preglednik podržava.
- Admin podešavanje zajedničkog cilja zahtijeva postojeću administratorsku dozvolu `activities.review`; javni korisnici mogu čitati samo cilj, nikako ga mijenjati.
- SQL migracija: `supabase/migrations/20261202094724_community_goal_and_advanced_badges.sql`. Migracija je primijenjena na povezanu Supabase bazu.

## Kontakt-forma

Kontakt-forma i prijava problema šalju podatke na Supabase Edge Function `submit-contact-message`, koja provjerava unos i saglasnost, ograničava učestalost slanja i pohranjuje poruke u privatnu tabelu `contact_messages`. Opcionalni screenshot prijave problema pohranjuje se u privatni Storage bucket. Poruke se pregledaju kroz zaštićeni administratorski panel. Nema FormSubmit aktivacije.


## Administratorski panel

- Administratorski panel: https://maidcorbic.github.io/virtualna-novogodisnja-trka/admin.html
- Pristup je moguć samo postojećim Supabase Auth korisnicima koji su upisani u public.event_admins.
- Panel omogućava pregled registracija, odobravanje/odbijanje učesnika, pregled prijavljenih aktivnosti, donošenje odluka o dokazima i generisanje vremenski ograničenih linkova za privatne dokaze.
- Panel ne prikazuje niti čita pristupne tokene učesnika. Lični podaci i dokazi dostupni su samo kroz Supabase RLS pravila.
- Registracije se otvaraju 01.12.2026.; aktivnosti se otvaraju automatski 15.12.2026. uz serversku provjeru datuma.

### Funkcije kontrolnog centra

- Analitika: prijave po danima, odobreni kilometri po vrsti aktivnosti i zbirni pokazatelji događaja.
- Karton učesnika: osnovni podaci, status prijave, ostvarena distanca, diploma i historija aktivnosti.
- Radne liste sa stranicama za registracije, aktivnosti i kontakt-poruke; podaci se učitavaju u blokovima.
- Podrška: statusi poruka i predlošci odgovora za e-mail.
- Historija administratorskih radnji: odluke o prijavama i aktivnostima, promjene statusa poruka, upravljanje diplomama i kontrolnom listom.
- Zajednička kontrolna lista događaja čuva se u Supabase bazi i dostupna je ovlaštenim administratorima.
- Završni CSV izvještaj objedinjuje sažetak, učesnike i aktivnosti; ne sadrži pristupne tokene.

### Sigurnost i migracija kontrolnog centra

- Migracija: `supabase/migrations/20261201194617_admin_control_centre.sql`.
- Migracija je primijenjena na povezanu Supabase bazu.
- Tabele `admin_audit_logs` i `admin_event_checklist` imaju uključen RLS. Anon korisnik nema pristup tim podacima.
- Upis u audit evidenciju ide kroz `admin_write_audit_log`, koja provjerava `auth.uid()` i administratorsku listu događaja.
- Ako se projekat postavlja na novu Supabase bazu, primijeniti migracije iz direktorija `supabase/migrations` prije korištenja ovih funkcija.


## Administratorski kontrolni centar

Admin panel uključuje centar obavijesti, napredni pregled dokaza i odluka, CSV/PDF izvještavanje, red transakcijskih e-mailova, provjere dostupnosti ključnih tabela i sigurnosni dnevnik sa automatskom odjavom nakon 30 minuta. MFA TOTP se može aktivirati iz administratorskog panela.

Transakcijski e-mailovi se pripremaju u tabeli `email_outbox`. Za stvarnu dostavu potrebno je u Supabase Edge Function secrets postaviti:
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL` (verifikovana adresa/domena u Resend)
- `CRON_SECRET` (duga, nasumična tajna)
- postojeće `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY`

Edge Function `send-admin-emails` prihvata samo POST zahtjev sa `Authorization: Bearer <CRON_SECRET>`. GitHub Actions workflow `.github/workflows/send-admin-emails.yml` sada poziva funkciju svakih 15 minuta i može se pokrenuti i ručno. Za aktivaciju dodati `CRON_SECRET` u GitHub repository Settings → Secrets and variables → Actions. U Supabase Edge Function secrets postaviti `CRON_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` i `RESEND_FROM_EMAIL`. Bez tih tajni poruke ostaju u redu i ništa se ne šalje. `RESEND_FROM_EMAIL` mora biti na verifikovanoj domeni u Resend. Ne unositi tajne u frontend, GitHub repozitorij ili javne fajlove.

PDF izvještaj se generiše kroz dijalog za štampu preglednika (izabrati „Save as PDF“ / „Sačuvaj kao PDF“). Dostupnost tabela u Admin panelu ne predstavlja zamjenu za provjeru Supabase Security Advisora, backup-a, retention rasporeda i pravne politike privatnosti.


## Server-side paginacija i agregati Admin panela

Registracije, aktivnosti i kontakt-poruke učitavaju se po 25 zapisa direktno iz Supabase baze uz tačan broj rezultata i server-side filtere. Dashboard statistika i grafici računaju se agregatno u PostgreSQL funkcijama, umjesto preuzimanja svih redova u preglednik. Pregled aktivnosti dobija provjeru mogućih duplikata na nivou cijele baze. Historija učesnika učitava se tek kada administrator otvori profil, a CSV i završni izvještaji preuzimaju kompletne rezultate tek na zahtjev administratora.

Nove migracije:
- `20261202000700_admin_server_pagination_aggregates.sql`
- `20261202000800_admin_activity_search_aggregates.sql`
- `20261202000900_admin_activity_duplicate_flags.sql`
- `20261202001000_remove_redundant_contact_index.sql`
- `20261202001100_activity_search_localized_labels.sql`
- `20261202001200_restrict_unused_public_participant_lists.sql`
- `20261202001300_restrict_unused_public_stats_rpcs.sql`
- `20261202001400_enforce_registration_open_date.sql`

RPC funkcije su `SECURITY INVOKER`, provjeravaju `public.is_event_admin()` i imaju EXECUTE privilegiju samo za `authenticated`; dodani su indeksi za sortiranje, filtere i provjeru duplikata.


Neaktivni javni RPC endpointi za listu odobrenih učesnika i leaderboard više nisu dostupni anonimnim ili prijavljenim korisnicima. Javni status učesnika i provjera finisher diplome ostaju dostupni kroz namjenske tokove koji provjeravaju pristupni token odnosno verifikacijski ID.

Javni agregatni RPC endpointi koji nisu pozivani iz trenutnog repozitorija (klubovi, države i ukupna statistika) također su zatvoreni. Javno su zadržani samo tokenom zaštićen status učesnika i verifikacija finisher kartice.


## Napredne javne funkcije zajednice

- Rang-lista prikazuje samo odobrene aktivnosti i odobrene učesnike. Ime se prikazuje samo ako je učesnik dao saglasnost za javni prikaz; u suprotnom se koristi pseudonim. Poredak se može promijeniti između ukupnih kilometara i broja aktivnosti.
- Profil, izmjena dozvoljenih profilnih podataka, privatna historija aktivnosti, napredak prema kilometarskim pragovima i bedževi dostupni su kroz kod učesnika i privatni pristupni token.
- QR verifikacija diplome/finisher kartice koristi postojeći jedinstveni verifikacijski ID i ne stavlja pristupni token u javni link.
- Mapa prikazuje samo agregirane podatke po državi, bez lokacije pojedinaca.
- Zid finishera prikazuje samo priznanja koja su izdata i nisu opozvana; javno ime zavisi od saglasnosti.
- Sportski kalendar prikazuje objavljene izazove u periodu 15.12.2026–15.01.2027. Dnevni izazovi su dobrovoljni i ne mijenjaju uslov od 4 km.
- Javni završni izvještaj se automatski otključava nakon 15.01.2027. i može se preuzeti kao CSV. Administratorski panel već sadrži detaljnije analitike i izvoz izvještaja.
- Javne RPC funkcije vraćaju samo agregate ili pseudonimizovane/izričito odobrene prikaze; privatni profili i aktivnosti ostaju token-zaštićeni.

Nova migracija: `supabase/migrations/20261202095700_public_community_views_and_calendar.sql` i `supabase/migrations/20261202100042_ranking_modes_and_calendar_index_cleanup.sql` i `supabase/migrations/20261202100341_privacy_harden_legacy_leaderboard_and_calendar_policies.sql` i `supabase/migrations/20261202100657_server_gate_final_event_report.sql`. Primijenjene je na povezanu Supabase bazu.


## Napredni administratorski operativni centar

- Centralne postavke događaja čuvaju naziv, period događaja, rok prijava, minimalnu distancu i režim održavanja.
- Rok prijava provjerava se u `register_participant`; period aktivnosti i režim održavanja provjeravaju se na nivou baze prije upisa aktivnosti.
- Kandidati za diplome i izdavanje diploma koriste centralno podešene datume i minimalnu ukupnu distancu.
- Operativni JSON izvoz isključuje pristupne tokene, ali sadrži lične podatke; čuvati ga kao povjerljiv dokument. Nije zamjena za Supabase Database Backups/PITR niti uključuje fizičke Storage datoteke ili Auth korisnike.
- Alat za kampanje priprema listu primalaca i tekst poruke za vanjski servis; ne šalje e-mail. Postojeći e-mail red je ograničen na transakcijske predloške.
- Provjera spremnosti testira administratorsku sesiju, RPC funkcije i pristup ključnim tabelama. Podsjetnici prikazuju trenutno stanje redova za obradu.

Nove migracije: `20261202123000_admin_event_controls.sql` i `20261202124500_dynamic_diploma_eligibility.sql` i `20261202124900_secure_dynamic_achievement_trigger.sql`.
