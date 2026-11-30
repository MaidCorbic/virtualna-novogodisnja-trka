# Predotvaranje prijava – kontrolna lista

Ovaj dokument razdvaja automatske provjere od koraka koji zahtijevaju pristup vlasnika Supabase/FormSubmit naloga. **Ne otvarati prijave dok sve obavezne stavke nisu označene kao završene.**

## 1. Mobilni i desktop prikaz

- [ ] GitHub Actions workflow `Website pre-launch smoke tests` prolazi.
- [ ] Pregledati artefakte `website-smoke-screenshots` na telefonu i računaru.
- [ ] Ručno provjeriti navigaciju, carousel, jezičke opcije, kontrast, obrazac i footer u stvarnom Android/iOS pregledniku.
- [ ] Testirati Chrome, Safari i Firefox ako su dostupni.
- Napomena: automatski test ne potvrđuje sve vizuelne detalje niti pristupačnost; služi kao regresijska provjera.

## 2. Slika za dijeljenje

- [x] Dodan je brendirani fajl `assets/social-preview.svg`.
- [x] Open Graph i Twitter meta oznake koriste lokalni fajl na GitHub Pages.
- [ ] Provjeriti javni URL nakon objave: https://maidcorbic.github.io/virtualna-novogodisnja-trka/assets/social-preview.svg
- [ ] Provjeriti preview u Facebook Sharing Debuggeru i LinkedIn Post Inspectoru.
- Važno: SVG podrška za social-card crawlers nije univerzalna. Ako servis ne prikaže sliku, objaviti PNG/JPG varijantu (1200×630) i promijeniti `og:image` i `twitter:image` na PNG/JPG. Ne oslanjati se na SVG dok preview nije potvrđen.

## 3. Kontakt-forma / FormSubmit

- [ ] Vlasnik sandučeta `detrix233@gmail.com` mora potvrditi aktivacijski e-mail koji šalje FormSubmit pri prvom korištenju.
- [ ] Poslati probni upit sa zasebne adrese i potvrditi prijem poruke i odgovor.
- [ ] Provjeriti spam/junk i da li su polja ime, e-mail, tema i poruka ispravno prikazana.
- [ ] Ako FormSubmit ne bude potvrđen, ne prikazivati formu kao funkcionalnu; koristiti direktni mailto kontakt ili drugi odobreni servis.
- [ ] Potvrditi da politika privatnosti jasno navodi FormSubmit kao vanjskog obrađivača i da je rok čuvanja kontakt-upita odgovarajući.

## 4. Supabase – konfiguracija i sigurnost

Frontend koristi projekat `https://cuuroeapokapqdxclxku.supabase.co`. Publishable key je predviđen za browser; **service_role ključ, DB lozinka i JWT tajne nikada ne smiju biti u repozitoriju ili frontend-u.**

U Supabase Dashboardu provjeriti:
- [ ] Projekat je aktivan i izabrana regija odgovara planu događaja (za većinu učesnika iz BiH/Evrope razmotriti Frankfurt ako je dostupna).
- [ ] Regija i stvarna lokacija pohrane potvrđene su u obavijesti o privatnosti.
- [ ] Sve migracije iz `supabase/migrations/` primijenjene su redom i bez greške.
- [ ] Privatni Storage bucket `activity-proofs` postoji; `public = false`; dozvoljeni MIME tipovi i limit 10 MB su ispravni.
- [ ] RLS je uključen na `participants`, `activity_submissions`, `event_admins` i `registration_rate_limits`.
- [ ] Anon korisnik nema direktan SELECT pristup ličnim podacima, dokazima ili rate-limit tabeli.
- [ ] `register_participant` je izvršiv samo od `service_role` nakon migracije rate-limit zaštite.
- [ ] `consume_registration_rate_limit` je izvršiv samo od `service_role`.
- [ ] `get_public_event_stats` i `get_public_country_stats` vraćaju samo agregate.
- [ ] Edge Function secrets sadrže `SUPABASE_URL` i `SUPABASE_SERVICE_ROLE_KEY`. Trenutna implementacija koristi HMAC sažetak izveden iz service-role ključa i ne zahtijeva zaseban `REGISTRATION_RATE_LIMIT_SECRET`. Nikakve tajne ne slati u chat niti commitati.
- [ ] Objavljene su Edge Functions `register-participant` i `submit-activity`; za obje je Verify JWT isključen samo zato što funkcije same provode kontrolu izvora/tokena.
- [ ] CORS dozvoljava samo `https://maidcorbic.github.io`.
- [ ] Postoji najmanje jedan provjereni administratorski Auth korisnik u `public.event_admins`; MFA uključiti gdje je dostupna.

Pokrenuti dijagnostički SQL (read-only):

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('participants','activity_submissions','event_admins','registration_rate_limits')
order by tablename;

select routine_name, grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name in (
    'register_participant',
    'consume_registration_rate_limit',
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
- [ ] Definisati kako se stvarno provjerava saglasnost roditelja/staratelja. Trenutni obrazac prikuplja ime, e-mail i checkbox potvrdu, ali sam checkbox ne dokazuje da je roditelj dao saglasnost.
- [ ] Pregledati prijenos podataka vanjskim servisima navedenim u politici privatnosti: Supabase, FormSubmit, Google Fonts, jsDelivr, Open-Meteo, Wikimedia Commons, tztz.ba i VisitorBadge. Posebno odlučiti da li je brojač posjeta VisitorBadge potreban i koji je pravni osnov za njegovo korištenje.
- [ ] Potvrditi rokove čuvanja i napraviti provjerljiv postupak brisanja. U repozitoriju trenutno nije vidljiv automatizirani raspored koji briše prijavne podatke nakon 12 mjeseci i dokaze/fotografije nakon 90 dana; odrediti odgovornu osobu, način i evidenciju izvršenja.
- [ ] Uvesti ograničenja učestalosti slanja aktivnosti i zaštitu od zloupotrebe privatnog Storage prostora. Trenutni endpoint za slanje aktivnosti provjerava token, format i veličinu fajla, ali nema vlastiti rate limit po učesniku/IP adresi.
- [ ] Odlučiti da li je potrebna dodatna provjera e-mail adrese i/ili CAPTCHA/Turnstile prije javnog otvaranja registracije.

## 6. End-to-end probni tok (stvarni Supabase projekat)

Koristiti testnu adresu e-pošte i testnog učesnika; nakon testa obrisati testne zapise i fajlove u skladu s pravilima.

- [ ] Registracija uspijeva i vraća jedinstveni kod i jednokratni token.
- [ ] Dupli e-mail je odbijen bez otkrivanja tuđih podataka.
- [ ] Prazna/nevažeća saglasnost i nepotpuna saglasnost staratelja za maloljetnika su odbijene.
- [ ] Rate limit: 6. zahtjev s iste IP adrese u satu i 4. zahtjev s istim e-mailom u danu budu odbijeni.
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

## Odluka o otvaranju

Tek kada su sve stavke 1–5 potvrđene, organizator može zasebno odobriti promjenu `REGISTRATION_ENABLED` i, tek kada počne period aktivnosti, `ACTIVITY_SUBMISSIONS_ENABLED`. Ove zastavice su namjerno ostavljene isključene u produkciji.
