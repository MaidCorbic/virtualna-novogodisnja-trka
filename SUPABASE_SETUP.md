# Supabase – postavljanje sistema trke

Ovaj projekat koristi Supabase kao privatni backend, dok GitHub Pages ostaje javni frontend.

## 1. Kreiranje projekta

1. Otvori https://supabase.com/dashboard i prijavi se.
2. Kreiraj novi projekat, npr. `virtualna-novogodisnja-trka`.
3. Izaberi regiju najbližu većini učesnika (npr. Frankfurt, ako je dostupna).
4. Sačuvaj Database Password na sigurnom mjestu. Ne stavljaj ga u GitHub.
5. Sačekaj da se projekat inicijalizira.

## 2. Kreiranje baze i pravila pristupa

1. U Supabase projektu otvori **SQL Editor**.
2. Pokreni sve migracije iz foldera `supabase/migrations/` redom prema nazivu datoteke:
   - `202611270001_initial_schema.sql`
   - `202611270002_public_stats_fix.sql`
   - `202611280001_activity_submission_auth.sql`
   - `202611280002_registration_cohort_and_distance_logic.sql`
   - `202611280003_registration_rate_limits.sql`
   - `202611280004_public_country_stats.sql`
   - `202611290001_add_ferata_activity.sql`
   - `202611300001_optional_participant_photo.sql`
   - `202611300002_activity_submission_rate_limits.sql`
   - `202611300003_index_activity_reviewed_by.sql`
3. Pokreni svaku migraciju jednom, redom. Ako Supabase prijavi grešku, nemoj nastavljati s narednim migracijama; sačuvaj poruku greške i prvo je provjeri.

Migracija kreira:
- privatnu evidenciju učesnika i njihovih prijava;
- evidenciju aktivnosti i statusa provjere;
- administratorsku listu;
- javne RPC funkcije za registraciju, provjeru vlastitog statusa i zbirnu statistiku;
- privatni Storage bucket `activity-proofs` za dokaze aktivnosti i opcionalne fotografije učesnika;
- Row Level Security pravila.

Javni korisnici nemaju direktan SELECT pristup ličnim podacima ni dokazima. Registracija i provjera statusa idu kroz ograničene RPC funkcije. Slanje dokaza ide kroz server-side Edge Function koja validira pristupni token, provjerava datum registracije i primjenjuje odgovarajući period aktivnosti. Dodatno ograničava slanje na 10 zahtjeva po IP adresi na sat i 5 aktivnosti po učesniku dnevno, prije bilo kakvog upisa u Storage. Migracija `202611300003_index_activity_reviewed_by.sql` dodaje indeks za administratorsko filtriranje aktivnosti po recenzentu.

## 3. Kreiranje administratorskog naloga

1. U Supabase otvori **Authentication → Users**.
2. Dodaj korisnika s e-mail adresom koju ćeš koristiti za administraciju.
3. Potvrdi/verificiraj taj nalog.
4. Kopiraj njegov UUID.
5. U SQL Editoru izvrši upit, zamjenjujući UUID stvarnim ID-em:

```sql
insert into public.event_admins (user_id)
values ('OVDJE-IDE-UUID-AUTH-KORISNIKA');
```

Nemoj javno objavljivati administratorski UUID niti dijeliti pristup tom nalogu.

## 4. Podaci za povezivanje frontend stranice

U Supabase otvori **Project Settings → API** (ili **Connect**, zavisno od prikaza) i pronađi:
- Project URL;
- anon/public/publishable key.

Ove dvije vrijednosti su nam potrebne za povezivanje javne stranice. U ovom projektu su vrijednosti već povezane u `supabase-client.js`. Ako ikada promijeniš Supabase projekat, ažuriraj samo Project URL i publishable/anon key u toj datoteci. Ne šalji ključeve u chat, a service-role ključ nikada ne stavljaj u frontend.

**Nikada ne šalji niti stavljaj u frontend:**
- `service_role` key;
- Secret API key;
- Database password;
- JWT signing secret.

Ako slučajno otkriješ neku od tih tajni, odmah je rotiraj u Supabase kontrolnoj tabli.

## 5. Objavljivanje Edge Function

Nakon primjene migracija, objavi Edge Functions `register-participant` i `submit-activity` iz odgovarajućih foldera pomoću Supabase CLI-ja ili Dashboarda. Obje koriste `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY` serverske varijable; service-role ključ nikada ne smije biti u frontend kodu. `submit-activity` primjenjuje limit 10 zahtjeva/IP/sat i 5 zahtjeva/učesnik/dan. Objavi i `cleanup-retention` prema odjeljku 6.

## 6. Automatsko brisanje podataka po rokovima

Funkcija `cleanup-retention` uklanja dokaze i opcionalne fotografije 90 dana nakon konačne objave rezultata, poruke i prijave zajedničkog chata nakon istog roka, a prijavne podatke 12 mjeseci nakon završetka događaja. Istekle chat sesije i hashirani zapisi pokušaja prijave čiste se zasebnim kraćim rokovima. Brisanje fajlova ide kroz Supabase Storage API; tek nakon uspješnog uklanjanja fajlova brišu se pripadajući redovi aktivnosti.

1. Objavi `supabase/functions/cleanup-retention/index.ts` kao Edge Function `cleanup-retention`.
2. U Edge Function secrets postavi:
   - `CRON_SECRET`: nasumičan tajni niz od najmanje 32 bajta.
   - `EVENT_END_AT`: stvarni završetak događaja u ISO 8601 UTC formatu. Prema objavljenom roku, takmičenje završava 15.01.2027. u 23:59:59 po vremenu u BiH, što odgovara `2027-01-15T22:59:59Z`.
   - `RESULTS_PUBLISHED_AT`: ostavi nepostavljenim do stvarne objave konačnih rezultata. Nakon objave unesi tačan datum i vrijeme u ISO 8601 UTC formatu; vrijednost mora biti jednaka ili kasnija od `EVENT_END_AT`.
3. U Supabase Cron ili pouzdanom vanjskom scheduleru podesi dnevni POST poziv na `https://cuuroeapokapqdxclxku.supabase.co/functions/v1/cleanup-retention` sa zaglavljem `Authorization: Bearer <CRON_SECRET>`. Ne stavljaj tajnu u repozitorij, URL ili frontend.
4. Prvi poziv će prije isteka roka vratiti datum narednog brisanja bez uklanjanja podataka. Nakon pokretanja provjeravaj odgovor funkcije i logove; ne označavaj stavku kao završenu dok dnevni scheduler ne bude aktivan i probni poziv potvrđen.

Funkcija ne može sama znati kada su konačni rezultati zaista objavljeni: `RESULTS_PUBLISHED_AT` mora unijeti organizator nakon stvarne objave. Do završetka događaja funkcija vraća siguran odgovor bez brisanja i bez potrebe za ovim secretom. Ako datum objave nije unesen nakon završetka, automatizacija prijavljuje konfiguracijsku grešku i ne briše ništa. Ako se datum ili vrijeme rezultata promijeni, ažuriraj secret prije isteka roka. Događaj završava 15.01.2027. u 23:59:59 po vremenu u BiH (`2027-01-15T22:59:59Z`); rok od 90 dana za dokaze počinje od stvarnog vremena objave konačnog poretka.

## 7. Sigurnosna podešavanja Auth-a

U Supabase Dashboardu otvori **Authentication → Settings / Password Security** i, ako plan projekta podržava opciju, uključi **Leaked Password Protection** (provjeru kompromitovanih lozinki). Postavi minimalnu dužinu lozinke na najmanje 12 znakova i uključi zahtjev za velikim/malim slovima, brojevima i simbolima gdje je podržano. Ova opcija nije promijenjena kroz automatizaciju jer dostupni API pristup ne izlaže Auth konfiguraciju.

Sigurnosni savjetnik prijavljuje `get_participant_status`, `get_public_event_stats`, `get_public_country_stats` i `is_event_admin` kao `SECURITY DEFINER` funkcije dostupne odgovarajućim ulogama. To je namjerno za postojeći dizajn: prve tri moraju ograničeno vratiti status uz kod+token odnosno javne agregate mimo RLS-a, a `is_event_admin()` provjerava administratorsko članstvo. Ne uklanjati njihova prava bez zamjenske implementacije i regresijskih testova. Rate-limit tabele imaju uključen RLS bez politika namjerno; pristup se obavlja isključivo kroz privilegirane serverske funkcije.

## 8. Šta ostaje isključeno

Frontend zastavice `REGISTRATION_ENABLED` i `ACTIVITY_SUBMISSIONS_ENABLED` namjerno ostaju `false` dok se ne potvrde pravni osnovi i rokovi čuvanja, ne primijene sve migracije na stvarnoj Supabase bazi i ne objave sve Edge Function verzije. Prijava zahtijeva izričitu samopotvrdu da učesnik ima najmanje 18 godina; serverski endpoint odbija zahtjeve bez te potvrde i zahtjeve označene kao maloljetne. Samopotvrda nije nezavisna provjera dobi i ne sprečava osobu da lažno potvrdi dob. Ako je potrebna pouzdana dobna kontrola, prije otvaranja prijava treba uvesti proporcionalan i zakonit postupak verifikacije. Samo izmjena GitHub repozitorija ne ažurira Supabase bazu niti Edge Functions. Prije otvaranja obavezno izvrši probni tok: registracija → kod i token → administratorsko odobrenje → slanje dokaza (uključujući Feratu) → pregled/odobrenje aktivnosti → status učesnika → digitalna medalja. Testiraj i odbijanje neispravnog tokena, dupli e-mail, nedozvoljeni format/veličinu fajla, pogrešan datum i oba perioda aktivnosti. Ne otvaraj forme dok svaki korak ne prođe na stvarnom projektu.


## 9. Administratorski panel

Nakon što GitHub Pages objavi izmjene, administratorski panel je dostupan na:

https://maidcorbic.github.io/virtualna-novogodisnja-trka/admin.html

Prijava koristi postojeći Supabase Auth nalog. Nakon prijave, panel poziva `public.is_event_admin()` i prikazuje podatke samo ako je korisnik član `public.event_admins`. Pregled i izmjene podataka i dalje su zaštićeni RLS pravilima. Dokazi aktivnosti otvaraju se preko potpisanih linkova koji ističu nakon pet minuta. Panel ne koristi niti izlaže `service_role` ključ.

Nije potrebna nova SQL migracija za administratorski panel jer koristi postojeće tabele, funkciju `is_event_admin()`, RLS politike i privatni Storage bucket iz ranijih migracija.

## 10. Zaštita registracijskog endpointa (prije otvaranja prijava)

Registracija se obrađuje preko Edge Function `register-participant`, a ne direktnim pozivom javnog RPC-a iz preglednika. Endpoint primjenjuje ograničenje od najviše 5 pokušaja po IP adresi u jednom satu i 3 pokušaja po e-mail adresi u jednom danu. Identifikatori se u tabeli čuvaju kao HMAC-SHA-256 sažeci; sirove IP adrese i e-mail adrese ne upisuju se u tabelu ograničenja.

Prije objave endpointa:
1. Primijeni migracije `202611280003_registration_rate_limits.sql` i `202611300002_activity_submission_rate_limits.sql` u Supabase SQL Editoru.
2. Objavi `supabase/functions/register-participant/index.ts` kao Edge Function `register-participant`.
3. U postavkama funkcije isključi **Verify JWT** (javna registracija koristi publishable/anon ključ; funkcija sama provjerava Origin, validaciju i ograničenja).
4. Provjeri da su serverske varijable `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY` postavljene u Edge Functions secrets. Service-role ključ se ne smije unositi u GitHub niti frontend.
5. Testiraj dozvoljen zahtjev, prekoračenje IP limita, prekoračenje email limita, dupli e-mail i pokušaj direktnog poziva `register_participant` iz anon klijenta (mora biti odbijen).
6. Objavi i provjeri `submit-activity` nakon primjene svih migracija; Ferata je podržana tek kada je migracija `202611290001_add_ferata_activity.sql` primijenjena.

Ograničenja su zaštitni sloj, a ne potpuna zaštita od botova ili distribuiranih napada. CAPTCHA/Turnstile i potvrda e-maila ostaju dodatni koraci koji zahtijevaju vanjske ključeve/usluge i konfiguraciju; ne otvaraj prijave dok ne odlučiš i testiraš da li su potrebni. Migracija i funkcija ne otvaraju registraciju; `REGISTRATION_ENABLED` ostaje `false`.


## 11. Opcionalna fotografija uz aktivnost

Migracija `202611300001_optional_participant_photo.sql` dodaje nullable polje `photo_object_path` u `activity_submissions`. Edge Function `submit-activity` prihvata opcionalnu fotografiju JPG/PNG/WEBP do 5 MB i čuva je u privatnom bucketu `activity-proofs`, odvojeno od obaveznog dokaza aktivnosti. Administratorski panel generiše zaseban potpisani link koji vrijedi pet minuta. Prije aktiviranja slanja aktivnosti primijeni migraciju, objavi ažuriranu Edge Function verziju i testiraj slanje bez fotografije i sa fotografijom. Fotografija nije uslov za učešće i ne smije se javno prikazivati bez zasebnog osnova/saglasnosti. Dokazi i fotografije čuvaju se prema objavljenom roku od 90 dana nakon konačnih rezultata.

## 12. Integracije aplikacija za praćenje aktivnosti

Trenutno nema direktnog OAuth povezivanja sa Stravom ili Google Fit-om. Učesnici mogu priložiti snimak ekrana iz aplikacije kao obavezni dokaz aktivnosti. Strava API ima posebna pravila za korištenje u virtualnim trkama i prije bilo kakve integracije potrebna je pisana potvrda/odobrenje Strave. Google Fit REST API je ugašen; za Android je aktuelni pravac Health Connect, koji je lokalni Android API i nije dostupan direktno iz obične GitHub Pages web-stranice. Ne prikazivati dugme „Poveži“ dok ne postoji odobren i testiran serverski/native tok.


## Javni poredak učesnika

Migracija `202611300004_public_leaderboard.sql` dodaje RPC `get_public_leaderboard()`. Funkcija javno vraća isključivo učesnički kod, državu i zbir odobrenih kilometara za odobrene učesnike. Ne vraća ime, e-mail, grad, dokaz aktivnosti, napomene niti interne ID-jeve. Redoslijed je po ukupnim kilometrima opadajuće, a kod učesnika služi kao stabilan kriterij za izjednačenja. Funkcija je namjerno dostupna anon korisnicima; execute privilegije su ograničene na anon i authenticated, a PUBLIC nema direktan grant.

Migracija `202611300005_lock_down_registration_rpcs.sql` dodatno ograničava `register_participant` i obje rate-limit RPC funkcije na `service_role`. Time se sprječava direktno pozivanje privilegovanih registracijskih funkcija preko javnog Data API-ja i zaobilaženje Edge Function provjera.


## Pilot feedback survey

The public pilot survey is stored in `public.pilot_feedback`. It contains four ratings (1–5), an optional improvement note (up to 200 characters), a survey version, and a server timestamp. It does not store participant names or email addresses. The table has RLS enabled and is not readable by public users; submissions are accepted only through the `submit-pilot-feedback` Edge Function. A separate, restricted table stores keyed IP hashes for rate limiting (up to three submissions per network per hour); raw IP addresses are not saved.

Deploy `supabase/functions/submit-pilot-feedback/index.ts` as `submit-pilot-feedback` with `verify_jwt = false`. Its server environment uses the existing `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets. Never copy the service-role key to the frontend.


## 13. Napredni zajednički chat

Nadogradnja chata dodaje privatne razgovore između odobrenih učesnika, pretragu zajedničkih poruka, broj trenutno aktivnih učesnika, glasovne poruke u privatnim razgovorima i individualne potvrde čitanja. Privatne poruke i glasovni fajlovi obrađuju se isključivo kroz Edge Function `race-chat`; tabele imaju uključen RLS i nemaju direktan pristup za `anon` ili `authenticated`. Bucket `race-chat-voice` je privatan, a linkovi za reprodukciju ističu nakon 15 minuta.

### Web Push konfiguracija

Za stvarnu dostavu push obavijesti potrebno je jednom generisati VAPID par ključeva, npr. komandom `npx web-push generate-vapid-keys` u pouzdanom lokalnom okruženju. Privatni ključ nikada ne stavljati u repozitorij.

U Supabase Dashboardu → Edge Functions → Secrets postaviti:
- `VAPID_PUBLIC_KEY` – javni VAPID ključ;
- `VAPID_PRIVATE_KEY` – privatni VAPID ključ;
- `VAPID_SUBJECT` – kontakt u formatu `mailto:kontakt@tvoja-domena`.

U `supabase-config.js` postaviti istu vrijednost javnog ključa u `RACE_CHAT_VAPID_PUBLIC_KEY`. Zatim objaviti Edge Function `race-chat` i stranicu. Učesnik mora eksplicitno uključiti obavijesti u pregledniku. Push dostava zavisi od podrške preglednika i dozvole korisnika; iOS zahtijeva da web-aplikacija bude dodana na početni ekran i da korisnik uključi obavijesti. Bez VAPID tajni, pretplata se ne može aktivirati i server ne šalje push poruke.

### Mobilno i desktop ponašanje

Isti widget i isti backend koriste se na desktopu i telefonu. Snimanje glasa zahtijeva HTTPS, dozvolu mikrofona i podršku za `MediaRecorder`. Ako preglednik ne podržava snimanje, tekstualne privatne poruke i ostale funkcije ostaju dostupne.
