# Admin Dashboard v2

Nova izolovana administrativna aplikacija za Virtualnu novogodišnju trku.

## Status
- Implementirana je nova responsivna osnova za desktop, tablet i mobilne uređaje.
- Aplikacija je izolovana u direktoriju `admin-v2/`; postojeći `admin.html` i njegove module nisu izmijenjeni.
- Povezivanje koristi postojeći shared Supabase client, Supabase Auth i postojeći `is_event_admin()` RPC.
- Nema novih tabela, migracija niti pristupa service-role ključu.
- Nova verzija je početni UI/functional slice; kompletna migracija modula i regresijska provjera slijede prije promjene javne admin rute.

## Lokalni pregled
Otvori `admin-v2/index.html` kroz lokalni HTTP server (ES modules ne rade pouzdano na file://).

## Sljedeće faze
1. Integrisati postojeće module: registracije i statusne odluke, dokaze i moderaciju, žalbe, diplome, podršku, analitiku, obavijesti, uloge, MFA i audit.
2. Uvesti server-side paginaciju i filtere za sve liste; bez neograničenih SELECT upita.
3. Dodati MFA challenge/recovery tok usklađen s postojećim admin implementacijama.
4. Dodati end-to-end provjere za mobile i desktop i regresiju sigurnosnih dozvola.
5. Prebaciti admin rutu nakon staging provjere; zatim ukloniti legacy admin UI/module kroz odvojeni cleanup PR, bez brisanja podataka ili sigurnosnih SQL migracija.

## Sigurnosna napomena
Ovaj početni pregled ne omogućava mutacije nad prijavama ili aktivnostima. Za produkciju se svaka akcija mora povezati s postojećim RPC/Edge Function tokovima, dozvolama po ulozi, MFA pravilima i audit logom.
