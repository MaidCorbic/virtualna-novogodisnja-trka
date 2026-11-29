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
3. Pokreni svaku migraciju jednom, redom. Ako Supabase prijavi grešku, nemoj nastavljati s narednim migracijama; sačuvaj poruku greške i prvo je provjeri.

Migracija kreira:
- privatnu evidenciju učesnika i njihovih prijava;
- evidenciju aktivnosti i statusa provjere;
- administratorsku listu;
- javne RPC funkcije za registraciju, provjeru vlastitog statusa i zbirnu statistiku;
- privatni Storage bucket `activity-proofs` za dokaze aktivnosti;
- Row Level Security pravila.

Javni korisnici nemaju direktan SELECT pristup ličnim podacima ni dokazima. Registracija i provjera statusa idu kroz ograničene RPC funkcije. Slanje dokaza ide kroz server-side Edge Function koja validira pristupni token, provjerava datum registracije i primjenjuje odgovarajući period aktivnosti.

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

Ove dvije vrijednosti su nam potrebne za povezivanje javne stranice. Pošalji ih ovdje kada projekat bude kreiran. To nisu administratorske tajne, ali ih svejedno nemoj lijepiti u javne objave.

**Nikada ne šalji niti stavljaj u frontend:**
- `service_role` key;
- Secret API key;
- Database password;
- JWT signing secret.

Ako slučajno otkriješ neku od tih tajni, odmah je rotiraj u Supabase kontrolnoj tabli.

## 5. Objavljivanje Edge Function

Nakon primjene migracija, objavi ažuriranu funkciju `submit-activity` iz foldera `supabase/functions/submit-activity/` pomoću Supabase CLI-ja ili Dashboarda. Funkcija koristi `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY` serverske varijable; service-role ključ nikada ne smije biti u frontend kodu.

## 6. Šta ostaje isključeno

Frontend zastavice `REGISTRATION_ENABLED` i `ACTIVITY_SUBMISSIONS_ENABLED` namjerno ostaju `false` dok se ne potvrde pravni osnovi i rokovi čuvanja, ne primijene sve migracije na stvarnoj Supabase bazi i ne objave obje Edge Function verzije. Samo izmjena GitHub repozitorija ne ažurira Supabase bazu niti Edge Functions. Prije otvaranja obavezno izvrši probni tok: registracija → kod i token → administratorsko odobrenje → slanje dokaza (uključujući Feratu) → pregled/odobrenje aktivnosti → status učesnika → digitalna medalja. Testiraj i odbijanje neispravnog tokena, dupli e-mail, nedozvoljeni format/veličinu fajla, pogrešan datum i oba perioda aktivnosti. Ne otvaraj forme dok svaki korak ne prođe na stvarnom projektu.


## 7. Administratorski panel

Nakon što GitHub Pages objavi izmjene, administratorski panel je dostupan na:

https://maidcorbic.github.io/virtualna-novogodisnja-trka/admin.html

Prijava koristi postojeći Supabase Auth nalog. Nakon prijave, panel poziva `public.is_event_admin()` i prikazuje podatke samo ako je korisnik član `public.event_admins`. Pregled i izmjene podataka i dalje su zaštićeni RLS pravilima. Dokazi aktivnosti otvaraju se preko potpisanih linkova koji ističu nakon pet minuta. Panel ne koristi niti izlaže `service_role` ključ.

Nije potrebna nova SQL migracija za administratorski panel jer koristi postojeće tabele, funkciju `is_event_admin()`, RLS politike i privatni Storage bucket iz ranijih migracija.

## 8. Zaštita registracijskog endpointa (prije otvaranja prijava)

Registracija se obrađuje preko Edge Function `register-participant`, a ne direktnim pozivom javnog RPC-a iz preglednika. Endpoint primjenjuje ograničenje od najviše 5 pokušaja po IP adresi u jednom satu i 3 pokušaja po e-mail adresi u jednom danu. Identifikatori se u tabeli čuvaju kao HMAC-SHA-256 sažeci; sirove IP adrese i e-mail adrese ne upisuju se u tabelu ograničenja.

Prije objave endpointa:
1. Primijeni migraciju `202611280003_registration_rate_limits.sql` u Supabase SQL Editoru.
2. Objavi `supabase/functions/register-participant/index.ts` kao Edge Function `register-participant`.
3. U postavkama funkcije isključi **Verify JWT** (javna registracija koristi publishable/anon ključ; funkcija sama provjerava Origin, validaciju i ograničenja).
4. Provjeri da su serverske varijable `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY` postavljene u Edge Functions secrets. Service-role ključ se ne smije unositi u GitHub niti frontend.
5. Testiraj dozvoljen zahtjev, prekoračenje IP limita, prekoračenje email limita, dupli e-mail i pokušaj direktnog poziva `register_participant` iz anon klijenta (mora biti odbijen).
6. Objavi i provjeri `submit-activity` nakon primjene svih migracija; Ferata je podržana tek kada je migracija `202611290001_add_ferata_activity.sql` primijenjena.

Ograničenja su zaštitni sloj, a ne potpuna zaštita od botova ili distribuiranih napada. Prije javnog otvaranja razmotri CAPTCHA/Turnstile i provjeru e-maila. Migracija i funkcija ne otvaraju registraciju; `REGISTRATION_ENABLED` ostaje `false`.
