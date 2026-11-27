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
2. Otvori datoteku `supabase/migrations/202611270001_initial_schema.sql` iz ovog repozitorija.
3. Kopiraj cijeli SQL sadržaj u SQL Editor i pokreni ga.
4. Ako Supabase prijavi grešku, nemoj pokretati izmijenjene upite naslijepo; sačuvaj poruku greške i prvo je provjeri.

Migracija kreira:
- privatnu evidenciju učesnika i njihovih prijava;
- evidenciju aktivnosti i statusa provjere;
- administratorsku listu;
- javne RPC funkcije za registraciju, provjeru vlastitog statusa i zbirnu statistiku;
- privatni Storage bucket `activity-proofs` za dokaze aktivnosti;
- Row Level Security pravila.

Javni korisnici nemaju direktan SELECT pristup ličnim podacima ni dokazima. Registracija i provjera statusa idu kroz ograničene RPC funkcije. Slanje dokaza će ići kroz server-side Edge Function koja će validirati pristupni token.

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

## 5. Šta još nije aktivirano

Ova početna migracija postavlja sigurnu osnovu baze. Ona sama po sebi još ne aktivira javne obrasce. Sljedeći koraci implementacije su:
1. server-side Edge Function za prijem i validaciju dokaza;
2. frontend obrazac prijave na postojećoj stranici;
3. sigurna provjera statusa pomoću koda učesnika i tajnog pristupnog tokena;
4. administratorski panel za odobravanje prijava i aktivnosti;
5. generisanje diploma i medalja;
6. povezivanje javne statistike s potvrđenim rezultatima.

Prije otvaranja prijava treba dopuniti politiku privatnosti stvarnim nazivima pružalaca usluga, rokovima čuvanja i kontaktom za zahtjeve u vezi s ličnim podacima. Trenutna kontakt-forma je odvojena od sistema prijava.
