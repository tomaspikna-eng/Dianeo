# DIANEO WEB 0.1.1 – uzavretý pilot

Frontend: HTML, CSS, JavaScript. GitHub slúži na verzovanie a statický hosting.
Backend: existujúci Supabase. Hosting: GitHub Pages (len statické súbory).

## Verejná adresa (GitHub Pages)
Repozitár je verejný a web sa zverejňuje cez GitHub Pages z vetvy main:
https://tomaspikna-eng.github.io/Dianeo/  (koreňová stránka presmeruje do web/)
Každý commit do main sa zverejní automaticky do pár minút.
V mobile: otvor adresu v Chrome (Android) alebo Safari (iPhone) a zvoľ
„Pridať na plochu“. DIANEO sa potom otvára ako aplikácia na celú obrazovku.
Bezpečnostné pravidlá (CSP) sú v index.html, lebo GitHub Pages nedovoľuje
vlastné hlavičky. Frontend obsahuje iba verejný publishable key Supabase,
prístup k údajom chráni prihlásenie, RLS a schválenie v dianeo_pilot_members.

## Spustenie na notebooku
GitHub Desktop: Fetch origin / Pull origin. Repository > Show in Explorer.
Otvor priečinok web a dvakrát klikni na start-local.bat.
Prehliadač sa otvorí na http://127.0.0.1:8765.
Server používa existujúci Python 3, bez npm a ďalších balíkov.
Podáva iba explicitne povolené frontendové súbory vrátane manifestu a ikon, bez výpisu priečinkov.
Frontend obsahuje len verejný publishable key Supabase.
Relácia sa štandardne drží v pamäti. Pri výslovnej voľbe Zostať prihlásený na tomto zariadení sa v localStorage uchováva obnovovací token; pri nedostupnom localStorage sa použije sessionStorage. Odhlásenie vyčistí obe úložiská. Pri obnove sa token rotuje; dočasná chyba načítania údajov ho nevymaže. Úložisko prehliadača nechráni pred XSS. Na zdieľanom zariadení túto voľbu nepoužívaj.

## Mobilné testovanie v lokálnej sieti
Layout je responzívny. Pre skutočný mobilný test bez externého hostingu
je pripravená voľba servera:
  py -3 local-server.py --bind <súkromná IPv4 notebooku> --cert <cert.pem> --key <key.pem> --no-browser
Certifikát musí zodpovedať použitej IP a telefón mu musí dôverovať.
Kľúče certifikátu uchovaj mimo repozitára. Použi len vlastnú dôveryhodnú
súkromnú sieť, nepovoľuj port forwarding ani verejný prístup.
Nevypínaj overovanie certifikátov. Bežné HTTP cez LAN je zámerne zakázané.
Mobilný režim ešte nebol overený na reálnom telefóne.

## Prihlásenie
Supabase Dashboard > Authentication > Users > Add user.
Vytvor vlastný účet so silným heslom. Správca následne schváli jeho UUID
v public.dianeo_pilot_members. Bez schválenia nie je možný prístup.
Pred skutočnými zdravotnými údajmi over autentifikáciu, izoláciu účtov,
zálohy a ochranu dát. Najprv používaj fiktívne záznamy.

## Externé API
Edge Function dianeo-api je určená výhradne pre schválených testerov.
Existujúce kľúče nie sú regenerované. Ich pôvodné hodnoty zo Scanner Labu
patria iba do Supabase Edge Function Secrets:
ANTHROPIC_API_KEY, ANTHROPIC_MODEL, OPENAI_API_KEY, OPENAI_MODEL,
GEMINI_API_KEY, GEMINI_MODEL, FATSECRET_CLIENT_ID, FATSECRET_CLIENT_SECRET.
Použi už overené identifikátory modelov z pôvodnej konfigurácie.
Voliteľné sadzby PREFIX_INPUT_USD_PER_M a PREFIX_OUTPUT_USD_PER_M.
Limity: 25 modelových volaní, 120 databázových vyhľadávaní za 24 h
a najviac 12 volaní za minútu. API metriky neobsahujú fotky ani prompty.
Externé spracovanie sa spúšťa po potvrdení. Bez zásahov do liečby.
FatSecret podmienky ukladania údajov treba potvrdiť pred reálnym použitím.

## Overenie
Prihlásenie, fotoaparát, EAN, externé API a reálne výstupy zatiaľ
neboli end-to-end overené. Ručný EAN je dostupný; foto detekcia závisí
od podpory BarcodeDetector. PDF cez tlačový náhľad. Upozornenia v aplikácii sa počítajú z aktuálnych údajov; nejde o push notifikácie.
Pôvodný mobilný projekt a potravinový katalóg zostávajú zachované.

## Stabilizácia 0.1.1
V Denníku používateľ potvrdí úplnosť dňa až po evidovaní všetkých jedál a nápojov. Zmena jedla zneplatní potvrdenie. Súhrny príjmu používajú iba potvrdené dni; odporúčania potrebujú aspoň 14 ukončených potvrdených dní s príslušnou živinou. Pri zadaných alergiách, intoleranciách alebo preferenciách sú konkrétne automatické návrhy dočasne pozastavené do overenia kontrolnej vrstvy. Nejde o garanciu bezpečnosti potravín. Google Login zostáva vypnutý. Reálne API a zariadenia vyžadujú end-to-end testovanie.
