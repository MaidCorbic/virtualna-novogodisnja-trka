# Admin Dashboard v2

Nova izolovana administrativna aplikacija za Virtualnu novogodišnju trku.

## Implementirano u ovoj fazi
- Responsive desktop/tablet/mobile shell i navigacija.
- Login preko postojećeg Supabase Auth klijenta.
- TOTP MFA challenge za postojeće faktore; administratorska provjera tek nakon AAL2 kada je MFA obavezan; sigurno postavljanje dodatnih TOTP faktora iz sigurnosnog centra, oporavak lozinke putem Supabase Auth i automatska odjava nakon 12 sati neaktivnosti.
- Automatsko osvježavanje sažetka svakih 3 minute na desktopu i 5 minuta na telefonu, uz osvježavanje pri povratku u aktivni tab.
- Učitavanje role/permission snapshot-a preko `admin_get_my_permissions()`.
- Prikaz navigacije i sekcija prema permission scope-ovima.
- Agregatni dashboard preko `admin_dashboard_summary()`.
- Evidencija učesnika sa detaljnim profilom, kontaktom/starateljem, lokacijom, klubom, statusom diplome, historijom aktivnosti (20 po stranici), privatnim dokazima preko signed URL-a i historijom administratorskih odluka.
- Inbox podrške: server-side paginacija (25), pretraga kroz ime/e-mail/temu/sadržaj, filter statusa, privatni prilozi preko 5-minutnog signed URL-a iz postojećeg `activity-proofs` bucketa, promjena statusa/prioriteta, dodjela administratora i interne bilješke; mutacije su ograničene na `support.manage` i auditirane.
- Centar diploma: kandidati kroz `admin_diploma_candidates()`, izdavanje i opoziv kroz postojeće `admin_issue_certificate()` / `admin_revoke_certificate()` RPC funkcije.
- Žalbe: server-side paginacija (20), filter statusa, detalji aktivnosti, siguran signed URL za privatni dokaz (5 minuta) i odluka moderatora uz obavezno obrazloženje za prihvatanje/odbijanje.
- Centar klubova: postojeći `admin_club_stats()` server-side agregat, pretraga po nazivu/državi i sortiranje po članovima, kilometrima ili nazivu; prikazuje samo odobrene učesnike i odobrene aktivnosti u periodu događaja; naziv kluba se može urediti iz profila učesnika uz `clubs.manage`.
- Centar javnih objava: super-admin CRUD bez brisanja, kreiranje i uređivanje naslova/teksta/tipa/vremenskog prozora, statusi aktivna/zakazana/istekla/arhivirana, aktiviranje i arhiviranje preko `is_active`; sve mutacije imaju audit zapis i koriste postojeći RLS na `event_public_notices`.
- Email centar: pregled posljednjih 200 poruka, filteri po statusu, pretraga primaoca, brojači stanja i ponovni pokušaj failed poruke za super-admina; stvarno slanje ostaje na postojećem `send-admin-emails` Edge Function/CRON procesu.
- Administratorske uloge: dodjela/ažuriranje i uklanjanje pet postojećih rola preko `admin_set_user_role`, `admin_remove_user_role`, `admin_list_user_roles`; samo super-admin.
- Sigurnosni centar: MFA/AAL sesija, provjere Auth/RPC/tabela/Storage, administratorske notifikacije, sigurnosni događaji i audit za označavanje notifikacija.
- Community centar: uređivanje zajedničkog kilometarskog cilja, dnevni izazovi (kreiranje, izmjena, objava, brisanje) i volonterske prijave sa statusom i internom napomenom; koristi postojeće RLS dozvole `activities.review`.
- Operacije: centralne postavke događaja preko `admin_get_event_control_settings()` / `admin_update_event_control_settings()`, uz super-admin gate, potvrdu promjena i audit zapis; operativni JSON snapshot sa upozorenjem da nije puni backup; priprema e-mail kampanje sa CSV primaocima i TXT tekstom bez automatskog slanja.
- Kontrolna lista: zajednički operativni zadaci, standardni početni skup od 10 stavki i praćenje napretka preko postojeće `admin_event_checklist` tabele; samo super-admin.
- Napredna analitika: top finisheri i rezultati po državama preko postojećeg `admin_advanced_analytics()` RPC-a; nova migracija usklađuje klubove, analitiku i javne dnevne izazove s datumima iz `event_control_settings`.
- Promjena statusa poruke uz `support.manage` UI gate i audit zapis; statusi u UI-u pokrivaju aktivne vrijednosti u produkcijskoj šemi (`new`, `read`, `in_progress`, `replied`, `resolved`, `rejected`, `archived`).
- Statusne odluke nad prijavama, uz permission gate i audit zapis.
- Moderacija aktivnosti: detaljni pregled, kontrolna lista, privatni dokazi preko signed URL-a, provjera dokaza, oznake duplikata, dodjela moderatora (samo super-admin), ponovno otvaranje odluke, historija promjena, SLA mjerenja, pregled rizika i dnevni trendovi; koristi postojeće RLS/RPC funkcije.
- Ograničeni upiti: liste koriste male stranice umjesto neograničenog učitavanja; CSV izvoz je ograničen na trenutno učitanu stranicu i evidentiran audit zapisom.
- Nema novih tabela ili kolona niti service-role ključa. Jedna migracija zamjenjuje postojeće dashboard/club/advanced analytics RPC funkcije da koriste datume i minimalnu distancu iz `event_control_settings`, te usklađuje javni prikaz dnevnih izazova s tim datumima.

## Trenutna ograničenja
Ovo je staging/foundation build. Strava integracija je isključena za predaju aktivnosti u backendu, pa nije predstavljena kao aktivan kanal. Automatizovani browser smoke test za Admin v2 provjerava mockirani Auth/MFA tok, svih 16 modula i responsive širine 320–1440 px. Nije izvršen end-to-end test sa stvarnim administratorskim računima, live Supabase podacima, privatnim Storage objektima i email workerom. Za produkciju su obavezni staging testovi sa stvarnim rolama i provjera isporuke e-mailova. Stari admin ostaje dostupan dok novi ne prođe te provjere.

## Lokalni pregled
Otvori `admin-v2/index.html` kroz lokalni HTTP server. ES modules ne rade pouzdano na `file://`.

## Besplatna provjera migracija
- GitHub Actions workflow `.github/workflows/supabase-migration-validation.yml` podiže privremeni lokalni Supabase stack u runneru, bez kreiranja Supabase cloud projekta ili development branch-a.
- Workflow eksplicitno koristi `supabase/setup-cli@v3` sa `version: v2.stable`, jer CLI v3 mijenja format konfiguracije i ponašanje komandi.
- `supabase db reset --local --no-seed` replay-a sve migracije od početka; SQL contract test dodatno provjerava dinamičke datume, javna polja, RLS i EXECUTE privilegije.
- Stack se zaustavlja na kraju joba. Nema veze prema produkcijskoj bazi i ne koriste se produkcijski podaci.
- Lokalno pokretanje zahtijeva Docker-kompatibilan runtime i Supabase CLI; CI koristi GitHub-hosted runner.

## Preostali koraci do produkcije
1. Sačekati i proći GitHub Actions browser smoke testove za postojeći sajt i Admin v2.
2. Sačekati rezultat workflowa `Supabase migration validation`, koji na privremenoj lokalnoj bazi replay-a sve migracije i izvršava SQL contract test. Nakon toga staging test sa stvarnim Auth/RLS rolama ostaje opcionalan dodatni korak, a ne uslov za prvu tehničku provjeru.
3. Testirati prijavu, MFA enrollment/challenge, svaku rolu, sve mutacije, privatne priloge i e-mail worker na stagingu.
4. Pregledati desktop i telefone sa stvarnim Supabase podacima i administratorima.
5. Nakon odobrenja spojiti PR, objaviti novu admin rutu i provjeriti produkciju.
6. Tek nakon potvrde da nova ruta radi, otvoriti zaseban cleanup PR za uklanjanje legacy admin frontenda. Ne brisati podatke, Auth korisnike, Storage objekte niti sigurnosne migracije.

## Sigurnosna napomena
Svaka mutacija mora biti autorizovana server-side kroz postojeće RLS/RPC/Edge Function politike. UI provjere nisu zamjena za backend dozvole.

## Redizajn / izdanje iz decembra 2026.
- Svijetli i tamni režim, pamćenje izbora na uređaju i početni izbor prema sistemskoj temi.
- Grupisana bočna navigacija, zasebno skrolovanje, zatvaranje mobilnog menija preko Escape/backdrop kontrole i ARIA stanje.
- Ujednačene kartice, fokus-stanja, filteri, dijalozi i tamna tema za tabele/formulare.
- Filter trenda aktivnosti početni period čita preko ograničenog RPC-a za `activities.read` / `analytics.read`; super-admin-only RPC za sve postavke ostaje nepromijenjen.
- Stari admin ostaje dostupan. `admin-v2/` je paralelna verzija za pregled; glavni `/admin` se ne preusmjerava u ovoj fazi.

## Ograničenja prije produkcijskog prebacivanja
- Nova migracija `supabase/migrations/20261217145153_admin_analytics_event_dates.sql` pripremljena je u ovom PR-u, ali nije izvršena. Ona poravnava tri agregata sa centralnim `event_start_date`, `event_end_date` i `min_distance_km`, postavlja dinamički podrazumijevani period za `admin_activity_trends()`, dodaje ograničeni date-range RPC za administratore sa `activities.read` ili `analytics.read` i usklađuje javni filter dnevnih izazova preko postojećeg javnog stats RPC-a. Nema direktnog SELECT pristupa anon korisnika tabeli `event_control_settings`.
- Browser smoke testovi koriste mockirani Supabase Auth/RPC. Ne potvrđuju stvarni MFA račun, RLS/dozvole, privatne Storage priloge ni isporuku e-mailova.
- Ne prebacivati `admin.html`/`/admin` i ne primjenjivati SQL migraciju direktno na jedini produkcijski Supabase projekat dok se ne završi staging i ručni end-to-end test sa stvarnim administratorskim rolama.