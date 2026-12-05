# Strava integracija — postavljanje organizatora

Ovaj dokument je potreban za aktiviranje povezivanja Strave na produkciji.

## 1. Registruj Strava API aplikaciju

1. Otvori https://www.strava.com/settings/api.
2. Kreiraj aplikaciju za **Virtualna novogodišnja trka Tuzla 2026/2027**.
3. Kao Authorization Callback Domain postavi:
   `cuuroeapokapqdxclxku.supabase.co`
4. Sačuvaj i zabilježi **Client ID** i **Client Secret**.
5. Koristi samo scope `activity:read`. Integracija ne traži pravo izmjene ili objavljivanja aktivnosti na Stravi.

Tačan Redirect URI koji aplikacija šalje Stravi:
`https://cuuroeapokapqdxclxku.supabase.co/functions/v1/strava-integration?action=callback`

## 2. Postavi Supabase Edge Function secrets

U Supabase Dashboardu otvori:
Project `cuuroeapokapqdxclxku` → Edge Functions → Secrets

Dodaj sljedeće serverske tajne:

- `STRAVA_CLIENT_ID` — Client ID iz Strava API postavki
- `STRAVA_CLIENT_SECRET` — Client Secret iz Strava API postavki
- `STRAVA_TOKEN_ENCRYPTION_KEY` — nasumični tajni ključ od najmanje 32 znaka (preporučeno 64+ nasumična znaka)

Nemoj stavljati ove vrijednosti u HTML, JavaScript, GitHub Pages ili javni GitHub repozitorij. Nemoj slati Client Secret ili encryption key u chat.

Opcionalno:
- `STRAVA_REDIRECT_URI` — ako se postavlja, mora biti identičan Redirect URI iznad.

## 3. Strava kapacitet i odobrenje

Strava nove API aplikacije počinju u Single Player režimu (jedan povezani sportista). Nakon konfiguracije može se zatražiti kapacitet do 10 sportista. Za više od 10 povezanih sportista Strava zahtijeva pregled/odobrenje aplikacije. Produkcijska trka s javnim učesnicima zato ne može računati na neograničen broj povezivanja dok Strava ne odobri odgovarajući kapacitet.

Prije zahtjeva za povećanje kapaciteta pripremi:
- screenshot dugmeta za povezivanje Strave;
- screenshot liste aktivnosti i prikaza Strava izvora;
- opis da aplikacija čita samo aktivnosti koje je korisnik izričito odobrio;
- usklađenost sa Strava API Agreement i Brand Guidelines.

## 4. Šta integracija radi

- Učesnik se prvo autentificira postojećim učesničkim kodom i pristupnim tokenom.
- OAuth state je nasumičan, čuva se samo hash i ističe nakon 10 minuta; callback ga može iskoristiti samo jednom.
- Traži se samo `activity:read`; privatne aktivnosti koje zahtijevaju `activity:read_all` neće biti dostupne.
- Refresh token se šifrira AES-GCM algoritmom prije spremanja u tabelu dostupnu samo `service_role`.
- Server učitava aktivnosti iz perioda događaja, a učesnik bira jednu aktivnost.
- Server ponovo dohvaća detalje aktivnosti direktno sa Strave, provjerava vlasništvo, tip, datum i udaljenost.
- Jedna Strava aktivnost može se prijaviti samo jednom.
- Svaka prijava ide na `pending`; kilometri se priznaju tek nakon moderatorskog odobrenja.
- Učesnik može odspojiti račun. Brisanje veze uklanja pohranjeni refresh token.

## 5. Ograničenja

Strava API može vratiti 429 kada aplikacija dosegne limit zahtjeva. Lista je ograničena na 300 najnovijih aktivnosti u periodu trke po jednom učitavanju. Integracija podržava trčanje, hodanje, planinarenje, biciklizam i plivanje. Ostali Strava sportovi se ne nude za prijavu jer nisu mapirani na prihvaćene tipove aktivnosti događaja.

Povezivanje ne zaobilazi period dostave, pravila prijave, provjeru učesničkog koda/tokena, ograničenje broja prijava niti moderatorsko odobrenje.
