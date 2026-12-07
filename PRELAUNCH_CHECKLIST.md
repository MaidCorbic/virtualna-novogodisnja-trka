# Predotvaranje prijava – kontrolna lista

Ovaj dokument razdvaja automatske provjere od koraka koji zahtijevaju pristup vlasnika Supabase, GitHub Actions i Resend naloga. **Ne označavati završetak pripreme dok sve obavezne stavke nisu potvrđene.**

## 1. Mobilni i desktop prikaz

- [x] GitHub Actions workflow `Website pre-launch smoke tests` prolazi (run 46391296228, 30.11.2026.).
- [x] 30.11.2026. Pregledani CI screenshot artefakti `website-smoke-screenshots` (desktop i mobile full-page). Ovo ne zamjenjuje ručni test na stvarnom telefonu/računaru.
- [ ] Ručno provjeriti navigaciju, carousel, jezičke opcije, kontrast, obrazac i footer u stvarnom Android/iOS pregledniku.
- [ ] Testirati Chrome, Safari i Firefox ako su dostupni.
- Napomena: automatski test ne potvrđuje sve vizuelne detalje niti pristupačnost; služi kao regresijska provjera.

## 2. Slika za dijeljenje

- [x] Dodan je brendirani fajl `assets/social-preview.svg`.
- [x] Open Graph i Twitter meta oznake koriste lokalni fajl na GitHub Pages.
- [ ] Provjeriti javni URL nakon objave: https://maidcorbic.github.io/virtualna-novogodisnja-trka/assets/social-preview.svg
- [ ] Provjeriti preview u Facebook Sharing Debuggeru i LinkedIn Post Inspectoru.
- Važno: SVG podrška za social-card crawlers nije univerzalna. Ako servis ne prikaže sliku, objaviti PNG/JPG varijantu (1200×630) i promijeniti `og:image` i `twitter:image` na PNG/JPG. Ne oslanjati se na SVG dok preview nije potvrđen.

## 3. Kontakt-forme / Supabase Edge Function

- [x] Kontakt-forma i prijava problema koriste `submit-contact-message`; funkcija validira polja i saglasnost, ograničava slanje na 5 poruka po IP-u/sat i pohranjuje poruke u privatnu tabelu `contact_messages`.
- [x] Opcionalni prilozi uz prijavu problema ograničeni su na JPG/PNG/WEBP do 6 MB, provjerava se stvarni potpis datoteke i koristi se privatni Storage bucket.
- [ ] Vlasnik potvrđuje da su `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY` postavljeni u secrets Edge Function.
- [ ] Poslati kontrolisani probni upit i prijavu sa slikom; potvrditi da su poruke i prilog vidljivi samo u administratorskom panelu.
- [ ] Potvrditi obradu i rok čuvanja kontakt-poruka te ažurirati politiku privatnosti za Supabase i Resend (transakcijska e-mail dostava).

## 4. Supabase – konfiguracija i sigurnost

Frontend koristi projekat `https://cuuroeapokapqdxclxku.supabase.co`. Publishable key je predviđen za browser; **service_role ključ, DB lozinka i JWT tajne nikada ne smiju biti u repozitoriju ili frontend-u.**

U Supabase Dashboardu provjeriti:
- [ ] Projekat je aktivan i izabrana regija odgovara planu događaja (za većinu učesnika iz BiH/Evrope razmotriti Frankfurt ako je dostupna).
- [x] Regija je navedena u obavijesti o privatnosti: Supabase projekat je u `eu-west-1` (Irska). Potvrditi da ova lokacija odgovara planu organizatora.
- [x] Sve produkcijske migracije do `20261207175808_deduplicate_event_notice_read_policy.sql` potvrđene su u bazi; uključuju javni poredak, zaključavanje registracijskih RPC privilegija, zaštitu saglasnosti u javnom direktoriju i uklanjanje redundantne SELECT politike.
- [x] Privatni Storage bucket `activity-proofs` postoji; `public = false`; dozvoljeni MIME tipovi i limit 10 MB su potvrđeni.
- [x] RLS je uključen na svim tabelama u `public` šemi; 8 internih tabela nema javne politike i zato ostaje deny-all za anon/authenticated.
- [x] Anon korisnik nema direktan SELECT pristup ličnim podacima, dokazima ili rate-limit tabeli (provjereno SQL privilegijama).
- [x] `register_participant` je izvršiv samo od `service_role` nakon migracije rate-limit zaštite (provjereno SQL privilegijama).
- [x] `consume_registration_rate_limit` i `consume_activity_submission_rate_limit` izvršivi su samo od `service_role` (provjereno SQL privilegijama).
- [x] Migracije `202611300002_activity_submission_rate_limits.sql`, `202611300003_index_activity_reviewed_by.sql`, `202611300004_public_leaderboard.sql` i `202611300005_lock_down_registration_rpcs.sql` primijenjene su.
- [x] Edge Function `submit-activity` je aktivna, verzija 7, s ograničenjem od 10 zahtjeva/IP/sat i 5 zahtjeva/učesnik/dan.
- [x] `get_public_event_stats` i `get_public_country_stats` vraćaju samo agregate (SQL poziv provjeren; trenutno 0 učesnika i 0 km, bez podataka o pojedincima).
- Napomena: javni `SECURITY DEFINER` RPC-ovi uključuju agregate, pseudonimizirani poredak/feed/zid finišera i direktorij odobrenih učesnika. Status/profil učesnika zahtijeva kod i token, a administratorske funkcije provjeravaju ulogu. Direktorij vraća godine, klub i državu samo uz `public_name_consent=true`; ne ukidati javna prava bez zamjenske implementacije.
- [ ] Edge Function secrets sadrže `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY`. Trenutna implementacija koristi HMAC sažetak izveden iz service-role ključa i ne zahtijeva zaseban `REGISTRATION_RATE_LIMIT_SECRET`. Nikakve tajne ne slati u chat niti commitati.
- [x] Edge Functions `register-participant`, `submit-activity` i `cleanup-retention` su aktivne; prve dvije imaju Verify JWT isključen jer same provode kontrolu izvora/tokena, a cleanup funkcija koristi zaseban `CRON_SECRET`.
- [x] CORS u javnim Edge Functions `register-participant`, `submit-activity` i `submit-contact-message` ograničen je na `https://maidcorbic.github.io` (provjeren kod aktivnih funkcija).
- [x] MFA TOTP enrollment je dostupan u administratorskom panelu; svaki administratorski račun mora završiti enrollment i potvrditi prijavu drugim faktorom prije produkcijskog rada.

Pokrenuti dijagnostički SQL (read-only):

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('participants','activity_submissions','event_admins','registration_rate_limits','activity_submission_rate_limits')
order by tablename;

select routine_name, grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name in (
    'register_participant',
    'consume_registration_rate_limit',
    'consume_activity_submission_rate_limit',
    'get_participant_status',
    'get_public_event_stats',
    'get_public_country_stats',
    'verify_participant_for_activity_v2'
  )
order by routine_name, grantee;

select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'activity-proofs';
```

Rezultati moraju odgovarati očekivanim pravima iz migracija. Ako nešto odstupa, ne otvarati prijave.

## 5. Privatnost, maloljetnici i zaštita od zloupotrebe

- [ ] Potvrditi pravni osnov za svaku svrhu obrade i uskladiti tekst checkboxa za privatnost s tim osnovom; checkbox ne smije predstavljati neodređenu ili prisilnu saglasnost za sve obrade.
- [x] Obrazac zahtijeva samopotvrdu 18+, a Edge Function odbija zahtjeve bez nje i zahtjeve označene kao maloljetne. Ovo nije nezavisna provjera dobi i ne sprečava lažnu potvrdu; odlučiti o dodatnoj verifikaciji prije javnog otvaranja.
- [ ] Ako organizator želi uključiti maloljetnike, implementirati i testirati zaseban postupak verifikacije roditelja/staratelja prije uklanjanja backend zabrane.
- [ ] Pregledati prijenos podataka vanjskim servisima navedenim u politici privatnosti: Supabase, Resend (transakcijska e-mail dostava), Google Fonts, jsDelivr, Open-Meteo, Wikimedia Commons i tztz.ba. Brojač posjeta treće strane uklonjen je kako bi se smanjilo nepotrebno praćenje posjetilaca.
- [x] Dodana je Edge Function `cleanup-retention` za brisanje dokaza/fotografija 90 dana nakon konačnih rezultata i prijavnih podataka 12 mjeseci nakon završetka događaja.
- [ ] U Supabase Edge Function secrets postaviti `CRON_SECRET` i `EVENT_END_AT=2027-01-15T22:59:59Z`; istu vrijednost `CRON_SECRET` dodati u GitHub Actions Secrets. `RESULTS_PUBLISHED_AT` ostaviti nepostavljenim do stvarne objave rezultata, a zatim unijeti stvarni UTC timestamp. Dnevni GitHub workflow je pripremljen (`.github/workflows/retention-cleanup.yml`); potrebno je aktivirati tajnu i potvrditi ručni probni run.
- [ ] Potvrditi probni poziv, logove i stvarno izvršeno brisanje na testnim zapisima.
- [x] Javna tabela učesnika prikazuje godine, klub i državu samo uz `public_name_consent=true`; bez saglasnosti prikazuje samo inicijale i neutralne prazne vrijednosti. Testirano transakcijskim QA zapisima.
- [x] Dodan je serverski rate limit za slanje aktivnosti: 10 pokušaja po IP/sat i 5 po učesniku/dan; provjera se izvršava prije Storage upisa.
- [x] Migracija `202611300002_activity_submission_rate_limits.sql` je primijenjena; Edge Function `submit-activity` je aktivna (verzija 7).
- [ ] Razmotriti CAPTCHA/Turnstile kao dodatnu zaštitu od distribuiranih botova.
- [ ] U Supabase Auth postavkama uključiti Leaked Password Protection ako plan podržava tu opciju; sigurnosni savjetnik je trenutno prijavljuje kao isključenu.
- [ ] Odlučiti da li je potrebna dodatna provjera e-mail adrese i/ili CAPTCHA/Turnstile prije javnog otvaranja registracije.

## 6. End-to-end probni tok (stvarni Supabase projekat)

Koristiti testnu adresu e-pošte i testnog učesnika; nakon testa obrisati testne zapise i fajlove u skladu s pravilima.

- [x] 30.11.2026. Produkcijska DB provjera u rollback transakciji: učesnički status, 4,25 odobrenih km, javni poredak, zbirne statistike i statistika država prošli; testni zapisi nisu ostali u bazi.
- [x] 30.11.2026. Simuliran administratorski JWT kontekst: admin vidi testni zapis i može odobriti prijavu i aktivnost; javni poredak nakon odobravanja prikazuje 2,00 km. Test je završen sa ROLLBACK.
- [x] 30.11.2026. Simuliran neadministratorski JWT kontekst: `is_event_admin()` vraća false, a RLS ne prikazuje testnog učesnika.
- [x] 30.11.2026. Provjerene privilegije: anon/authenticated ne mogu pozvati registracijski RPC; samo service_role može. Javni poredak ostaje dostupan bez ličnih podataka.
- [x] 30.11.2026. U rollback transakciji provjereni pragovi rate limita: registracija 5/IP/sat i 3/e-mail/dan; aktivnosti 10/IP/sat i 5/učesnik/dan. Svi pragovi odbijaju naredni pokušaj kako je predviđeno; testni zapisi su rollbackani.
- [ ] Stvarni HTTP end-to-end test Edge Functions (registracija, upload dokaza, potpisani link) nije još izvršen jer bi registracija kreirala stvarni produkcijski zapis. Registracija je sada otvorena; slanje aktivnosti ostaje zaključano do 15.12.2026. Ne zaobilaziti datumske zaštite na produkciji.

- [ ] Registracija uspijeva i vraća jedinstveni kod i jednokratni token.
- [ ] Dupli e-mail je odbijen bez otkrivanja tuđih podataka.
- [ ] Prazna/nevažeća saglasnost i nepotpuna saglasnost staratelja za maloljetnika su odbijene.
- [ ] Rate limit registracije: 6. zahtjev s iste IP adrese u satu i 4. zahtjev s istim e-mailom u danu budu odbijeni.
- [ ] Rate limit aktivnosti: 11. zahtjev s iste IP adrese u satu i 6. zahtjev istog učesnika u danu budu odbijeni.
- [ ] Direktan poziv bez `adult_confirmation: true` odbija se server-side; samopotvrda ne provjerava stvarnu dob.
- [ ] Direktan anon poziv `register_participant` bude odbijen.
- [ ] Admin login radi; ne-admin nalog nema pristup panelu.
- [ ] Admin odobri testnog učesnika.
- [ ] Pogrešan token i neodobren učesnik ne mogu poslati aktivnost.
- [ ] Dokaz aktivnosti prihvata samo dozvoljene formate i stvarne file signatures; neispravan/prekoračen fajl se odbija.
- [ ] Aktivnost i opcionalna fotografija se čuvaju privatno; potpisani linkovi ističu nakon 5 minuta.
- [ ] Testirati aktivnosti za oba registracijska kohortna perioda i odbijanje datuma van perioda.
- [ ] Odbijena aktivnost ne povećava javne kilometre; odobrena aktivnost ih povećava.
- [ ] Status učesnika prikazuje samo podatke uz ispravan kod i token.
- [ ] Digitalna medalja se može generisati tek kada su prijava odobrena i najmanje 4 km aktivnosti odobreno.
- [ ] Testirati i greške mreže, osvježavanje stranice i ponovljeno slanje obrasca.
- [ ] Retention funkcija u testnom okruženju briše istekle fajlove prije redova aktivnosti, a zatim briše učesnike nakon 12 mjeseci.

## Odluka o otvaranju

Trenutno važeći status od 07.12.2026.: registracije su otvorene, dok je slanje aktivnosti automatski vremenski zaključano do 15.12.2026. Ne koristiti nepostojeće frontend zastavice `REGISTRATION_ENABLED` / `ACTIVITY_SUBMISSIONS_ENABLED` kao izvor istine; provjeravati stvarni kod i serverske kontrole.


## Javni poredak

- [x] Javni poredak prikazuje samo redni broj, učesnički kod, državu i ukupne odobrene kilometre.
- [x] Poredak računa samo aktivnosti sa statusom `approved` i učesnike sa statusom `approved`.
- [x] Lični podaci, e-mail adrese, dokazi i interne napomene nisu uključeni u javni RPC odgovor.
- [x] Privilegovani registracijski i rate-limit RPC-ovi ograničeni su na `service_role`.
- [ ] Nakon stvarnog probnog odobravanja aktivnosti potvrditi da se redoslijed i zbir javnog poretka ažuriraju očekivano.
- [ ] Prije objave konačnih rezultata izvršiti završni pregled svih aktivnosti i zaključati poredak organizatorskom objavom.


## Dodatna provjera 30.11.2026.

- [x] Produkcijski Supabase projekat je `ACTIVE_HEALTHY`, regija `eu-west-1`; Edge Functions `register-participant` v4, `submit-activity` v7 i `cleanup-retention` v2 su aktivne.
- [x] Smoke test i Pages deployment na commitu `d37a2e94a36d2d83681f4d7a7e6e5ec6d60ab2a3` završeni su uspješno.
- [x] Pregledani su desktop i mobile full-page screenshot artefakti iz CI. Potrebna je još ručna provjera na stvarnim uređajima/preglednicima.
- [x] SQL privilegije potvrđuju da anon nema direktan SELECT nad tabelama učesnika i aktivnosti; anon/authenticated nemaju EXECUTE na registracijskom RPC-u; service_role ima.
- [x] RLS test u simuliranom JWT kontekstu: admin može pristupiti i mijenjati testne zapise; ne-admin ne vidi učesnike. Testovi su rollbackani.
- [x] Baza je nakon testiranja čista: 0 učesnika, 0 aktivnosti, 0 dokaza u Storage-u i 0 testnih zapisa u rate-limit tabelama.
- [ ] Supabase Dashboard tajne ne mogu se potvrditi kroz dostupni projektni SQL/API pristup. Vlasnik mora potvrditi postojanje `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, te `CRON_SECRET` i `EVENT_END_AT` za retention workflow.
- [ ] Security Advisor i dalje prijavljuje Leaked Password Protection kao isključen. Uključiti u Auth postavkama ako je dostupno na planu.
- [ ] Security Advisor upozorava na javno izvršive `SECURITY DEFINER` RPC funkcije; pregledane su javne funkcije i provjereni token/role uslovi. Javna tabela učesnika je sada saglasnošću filtrirana. Rate-limit i druge interne tabele imaju RLS bez policy-ja, što namjerno znači deny-all pristup.
- [ ] Pravni osnov, obavijest o privatnosti i obrada podataka kod vanjskih procesora zahtijevaju potvrdu organizatora/pravni pregled; to se ne može zaključiti iz tehničkih testova.
- [ ] Kontakt-forma više ne koristi FormSubmit; koristi Supabase Edge Function. Ostaje vlasnički probni HTTP upit i potvrda da Resend obavijesti stižu nakon podešavanja secrets.
- [ ] Social preview nije potvrđen u Facebook/LinkedIn crawlerima; meta oznake trenutno koriste SVG, za koji podrška nije univerzalna.

**Odluka 30.11.2026. (historijska, zamijenjena 01.12.2026.):** registracije su tada bile zatvorene do početka prijava. Od 01.12.2026. prijave su otvorene; slanje aktivnosti ostaje zaključano do 15.12.2026. i zasebne provjere toka dokaza.


## Dodatne provjere kontrolnog centra (02.12.2026.)

- [x] Administratorske obavijesti, RLS i database triggeri dodani.
- [x] Red transakcijskih e-mailova i Edge Function `send-admin-emails` objavljeni.
- [x] TOTP MFA enrollment, evidencija sigurnosnih događaja i automatska odjava nakon 30 minuta dodani u Admin.
- [x] CSV i priprema PDF-a kroz browser print dostupni.
- [ ] Vlasnik mora postaviti `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CRON_SECRET` kao Supabase Edge Function secrets. Nikada ih ne unositi u GitHub ili frontend.
- [ ] Vlasnik mora potvrditi verifikovanu pošiljačku domenu u Resend i povezati pouzdan scheduler koji POST-a na `/functions/v1/send-admin-emails` uz `Authorization: Bearer CRON_SECRET`.
- [ ] Izvršiti stvarni probni e-mail nakon postavljanja tajni i potvrditi dostavu / retry.
- [ ] Uključiti Leaked Password Protection u Supabase Auth postavkama.
- [ ] Uključiti MFA za svaki administratorski račun i provjeriti prijavu s drugim faktorom.
- [ ] Ponoviti HTTP end-to-end i mobilni smoke test nakon što GitHub Pages završi deployment.
- [ ] Pregledati Supabase Security Advisor upozorenja za postojeće javne `SECURITY DEFINER` funkcije; ne uklanjati ih bez provjere javnih funkcija i pristupa.


## Optimizacija Admin panela (02.12.2026.)

- [x] Registracije, aktivnosti i kontakt-poruke prebačene na serversku paginaciju od 25 zapisa.
- [x] Server-side pretraga i filteri za sve tri evidencije.
- [x] Dashboard KPI i grafici prebačeni na agregatne PostgreSQL RPC funkcije.
- [x] Broj aktivnosti i odobrena kilometraža po učesniku učitavaju se agregatno za prikazanu stranicu.
- [x] Provjera duplikata aktivnosti radi na nivou cijele baze, a ne samo trenutno učitane stranice.
- [x] Historija aktivnosti učesnika učitava se na zahtjev pri otvaranju profila.
- [x] CSV i završni izvještaji preuzimaju sve filtrirane podatke tek na zahtjev.
- [ ] Obaviti ručni test svih filtera, stranica, statusnih promjena i izvoza kroz prijavljeni administratorski račun na GitHub Pages.

- [x] Pretraga aktivnosti prepoznaje i lokalizirane nazive vrsta aktivnosti.
- [x] Uklonjen je redundantni indeks kontakt-poruka nakon provjere Performance Advisora.

- [x] Javni direktorij odobrenih učesnika i poredak ostaju dostupni kroz namjenske RPC funkcije; puni podaci u direktoriju prikazuju se samo uz izričitu saglasnost, a poredak koristi pseudonim kada saglasnost nije data.
- [ ] Ručno potvrditi da javna stranica, status učesnika i verifikacija diplome rade nakon deploymenta.

- [x] Javni agregatni RPC-ovi za statistiku događaja i država ostaju dostupni jer vraćaju samo zbirne podatke; status/profil učesnika ostaje zaštićen kodom i tokenom, a verifikacija medalje koristi javni verifikacijski UUID.

- [x] Osvježene statistike klubova nakon administratorske izmjene podataka o klubu.


## Stvarni status obrazaca (01.12.2026.)

- [x] Registracijski obrazac je aktivan od 01.12.2026.
- [x] Database RPC `register_participant` provjerava da datum u Tuzli nije prije 01.12.2026. i nije poslije 15.01.2027.
- [x] Registracija ograničena na punoljetne osobe, uz obaveznu saglasnost privatnosti i pravila.
- [x] Obrazac aktivnosti je vremenski zaključan do 15.12.2026. u frontend kodu i u Edge Function `submit-activity`.
- [x] Glavni/produženi rok aktivnosti provjerava se prema datumu prijave učesnika.
- [ ] Izvršiti stvarni HTTP test registracije na produkciji i provjeriti potvrdu koda/tokena.
- [ ] Izvršiti HTTP test da slanje aktivnosti prije 15.12.2026. bude odbijeno, a nakon otvaranja dozvoljeno samo u odgovarajućem periodu.

- [x] Database-side opening date for registration added: 01.12.2026.


## Finalni status automatizacija i sigurnosti (01.12.2026.)

- [x] Supabase projekat je aktivan (ACTIVE_HEALTHY), PostgreSQL 17, regija eu-west-1.
- [x] Aktivne Edge Functions: register-participant, submit-activity, submit-contact-message, cleanup-retention i send-admin-emails.
- [x] Dodan GitHub Actions workflow .github/workflows/send-admin-emails.yml; pokreće red transakcijskih e-mailova svakih 15 minuta i podržava ručni run.
- [x] Postojeći workflow .github/workflows/retention-cleanup.yml pokreće retention cleanup dnevno u 03:17 UTC.
- [ ] Dodati GitHub Actions secret CRON_SECRET u repository Settings → Secrets and variables → Actions. Koristiti istu nasumičnu vrijednost kao u Supabase Edge Function secrets.
- [ ] U Supabase Edge Function secrets potvrditi/postaviti SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY i CRON_SECRET.
- [ ] Za e-mail dostavu postaviti RESEND_API_KEY i RESEND_FROM_EMAIL u Supabase Edge Function secrets; verifikovati pošiljačku domenu u Resend.
- [ ] Za retention postaviti EVENT_END_AT=2027-01-15T22:59:59Z. Ne postavljati RESULTS_PUBLISHED_AT unaprijed: unijeti stvarni UTC trenutak objave konačnih rezultata tek nakon što se objava zaista desi.
- [ ] Ručno pokrenuti oba GitHub workflowa nakon unosa tajni i provjeriti uspješan HTTP odgovor/logove. E-mail test poslati na kontrolisanu testnu adresu.
- [ ] U Supabase Dashboard → Authentication → Settings uključiti Leaked Password Protection ako je dostupna na korištenom planu. Trenutni Security Advisor je prijavljuje kao isključenu; promjena nije dostupna kroz povezane projektne alate.
- [ ] Svaki administrator mora lično završiti TOTP MFA enrollment i potvrditi prijavu drugim faktorom.
- [ ] Ponoviti produkcijske HTTP testove registracije, statusa učesnika, admin paginacije/izvoza i javne verifikacije diplome nakon GitHub Pages deploymenta.
- [ ] Ručno pregledati pravni osnov obrade, privatnost, Resend dostavu i stvarni prijem kontakt-poruke.

Sigurnosni nalaz (7.12.2026.): nema prijavljenih kritičnih nalaza. Preostala upozorenja su isključena Leaked Password Protection (vlasnička promjena u Auth postavkama), SECURITY DEFINER RPC-ovi za javne agregate/odobrene prikaze, tokenom zaštićene funkcije učesnika i administratorske funkcije sa provjerom uloge. Pregledom definicija potvrđeno je da administratorske funkcije provjeravaju odgovarajuće pravo; javna tabela učesnika sada vraća godine, klub i državu samo uz izričitu saglasnost. Informativni nalazi: 8 RLS-tabela bez javnih politika (namjerno zatvorene), 13 neindeksiranih stranih ključeva i 17 trenutno nekorištenih indeksa. Uklonjena je i redundantna SELECT politika za administratorske obavijesti. Ne uklanjati SECURITY DEFINER prava bez zamjenskog dizajna i regresijskog testa.

Ograničenje: dostupni povezani alati ne omogućavaju postavljanje Supabase Edge Function secrets, GitHub Actions secrets, Resend verifikacije niti Supabase Auth password-security postavki. Te stavke zahtijevaju vlasnički pristup dashboardima; ne unositi tajne u chat.
