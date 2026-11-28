# DIANEO Mobile 0.1.0 – Android demo (zdrojový projekt)

**Stav:** zdrojový kód, nie hotový APK. V prostredí nebol Android SDK ani Gradle a nefungovalo DNS pre npm/Google. Natívny build, kamera, SQLCipher na telefóne a živé API neboli overené. Testované boli výpočty a gateway s mock odpoveďou. Nepoužívaj demo na rozhodovanie o liečbe ani na uchovávanie jediného exemplára zdravotných údajov.

## 1. Vytvorenie APK (Windows)
1. Rozbaľ ZIP do samostatného priečinka. Nainštaluj Node.js LTS (min. 20.19) a Git, ak chýbajú. Založ si Expo účet na https://expo.dev/.
2. Spusti `build-apk.bat`. Nainštaluje závislosti, zosúladí ich s Expo SDK 54, prihlási ťa k Expo a vytvorí Android EAS preview APK. Pri prvej konfigurácii potvrď založenie Expo projektu a vygenerovanie Android keystore. Ak sa EAS spýta na Git, inicializuj repozitár bez tajných kľúčov; `.gitignore` a `.easignore` vylučujú backend a tajomstvá. EAS build podlieha kvóte a podmienkam účtu.
3. Po úspešnom builde otvor odkaz na APK na mobile, povoľ inštaláciu z daného zdroja a nainštaluj DIANEO. **Expo Go nestačí**: nemá tento SQLCipher build. Ponechaj si podpisový kľúč v EAS pre budúce aktualizácie.

## 2. Pripojenie externých API cez notebook
Lokálny denník, merania, ciele, PDF a ručný nákup nepotrebujú gateway. EAN, FatSecret, fotky a rozšírené odporúčania ho potrebujú.

1. V priečinku `backend` skopíruj existujúci súbor `.env` zo Scanner Labu 0.1.9. Ak ho nemáš, skopíruj `.env.example` ako `.env` a vlož svoje kľúče. Nikdy ich nedávaj do mobilného projektu, EAS alebo GitHubu. Modely používajú existujúce nastavenia Scanner Labu. Pre OFF nastav `OFF_CONTACT` na skutočný verejný kontakt projektu. Na FatSecret môže byť potrebné povoliť verejnú IP notebooku. Žiadne kľúče nie sú súčasťou ZIP.
2. Spusti `backend/start.bat` (Python 3.11+). V konzole uvidíš adresy notebooku a náhodný párovací kód. Povoľ port 8765 vo Windows Firewalle **len pre súkromnú sieť**, nikdy ho nesprístupňuj cez internet.
3. Na mobile, na rovnakej dôveryhodnej Wi-Fi, otvor Nastavenia (ozubené koliesko), zadaj napr. `http://192.168.1.10:8765` podľa skutočnej IP a párovací kód. Vyber model, ulož a otestuj pripojenie. Použi samostatné tlačidlá test OFF a FatSecret. Gateway musí bežať počas testov.
4. Demo povoľuje nešifrované HTTP len v súkromnej LAN (validácia adresy v klientovi). Prenos môže byť odpočúvaný účastníkmi siete, preto používaj výhradne vlastnú dôveryhodnú sieť a neidentifikujúce testovacie dáta. Pre reálne zdravotné dáta je nutná HTTPS gateway a riadna autentifikácia. Modelom sa po súhlase posiela fotografia alebo súhrn vrátane citlivých nutričných údajov, glykémie a obmedzení bez mena. Nie je to anonymizácia.

## 3. Obsah a testovanie
- Domov: tmavý dvojstĺpcový dashboard, oranžové Pridať jedlo a tyrkysové Pridať meranie, bez kontinuálneho grafu. Dáta začínajú prázdne, ciele si používateľ nastaví sám.
- Denník: časová os jedál a glykémie, filtre, detail, oprava a odstránenie.
- Scanner: natívna kamera EAN-8/EAN-13, UPC; ručný EAN, OFF, FatSecret textové vyhľadávanie (Basic angličtina), fotografia jedla a potvrdenie jednotlivých zložiek, ručný prepis etikety. Automatické OCR a automatické párovanie výsledku fotografie s FSP nie sú implementované. Nutričné odhady nie sú validované.
- Profil: výška, hmotnosť, preferencie, intolerancie, ciele, individuálne rozpätie glykémie. Rozpätie je uložené; klinické alarmy sa nevyhodnocujú.
- Prehľad: 7/30/90 dní, agregácie z evidovaných dní, cukry vs cieľ, lokálny textový report, rozšírený report a jedálniček pomocou Claude, PDF export cez systémové zdieľanie. Neúplný príjem sa nepovažuje za celý deň.
- Nákup: návrh z cieľov, denníka, agregovanej glykémie, preferencií, reportu a jedálnička; ručné položky, odškrtávanie a odstránenie. Návrh nie je matematicky garantovaná optimalizácia a môže vyžadovať opravy; množstvá a alergie musí skontrolovať používateľ.
- Ukladanie: SQLite s SQLCipher a náhodným kľúčom v SecureStore. Pri nedostupnom šifrovaní sa aplikácia odmietne spustiť. Natívne šifrovanie zatiaľ neoverené na zariadení. Bez povinnej registrácie.
- Jazyk: slovenské demo. Ďalšie jazyky a kompletná i18n vrstva ešte nie sú pripravené. Supabase nie je menené ani prepojené v tomto builde; nie je potrebné pre lokálny denník.

### Licencie a dáta
OFF: https://world.openfoodfacts.org/ (ODbL; obrázky majú vlastné licenčné podmienky). FatSecret: https://platform.fatsecret.com/. Neimportujeme celé databázy ani nebudujeme cache; v testovacom denníku zostáva potvrdená porcia a zdrojové ID. Pred produkčným použitím treba overiť podmienky FSP na uchovávanie osobných nutričných záznamov, licencie obrázkov a pravidlá GDPR. Metodika sacharidov: dostupné EÚ vs celkové USA; USA sa prepočíta odčítaním známej vlákniny, nejasné hodnoty ostávajú neznáme. Potraviny s nejednoznačným základom g/ml vyžadujú potvrdenie používateľa.

### Kontrola kódu
`npm test` (bez externých závislostí); `cd backend` a `python -m unittest discover -s tests -v` po inštalácii requirements. Pred prvým release spusti aj `npx expo-doctor` a vykonaj manuálny smoke test na reálnom telefóne. Závislosti sú nastavené na SDK 54, lockfile vznikne až pri inštalácii npm na stroji s prístupom k registru.
