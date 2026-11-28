# DIANEO 0.2 – jadro aplikácie

Tvoj inteligentný diabetický denník. *Odmeraj. Odfoť. Maj prehľad.*

```
mobile/   Android/iOS aplikácia (Expo SDK 54, React Native)
server/   backend pre Vercel – rozpoznávanie jedla cez Claude API
dianeo-mobile-010/   pôvodná verzia 0.1.0 (len na porovnanie, dá sa zmazať)
```

> **Stav:** zdrojový kód napísaný bez prístupu k npm, Android SDK a reálnemu telefónu.
> Logika (výpočty, súčty, prepočty) a backend sú pokryté testami. Natívny build, kamera,
> šifrovanie na zariadení a živé volanie Claude API treba overiť na telefóne – postup nižšie.
> Aplikácia nie je zdravotnícka pomôcka a nezasahuje do liečby.

## Čo je vo verzii 0.2

| Modul | Funkcie |
|---|---|
| **Domov** | Môj deň: posledná glykémia so stavom voči cieľu, kalórie a 5 živín s cieľmi, sacharidové jednotky (1 SJ = 10 g), merania dnes, posledné záznamy, tlačidlá Pridať jedlo / Pridať meranie |
| **Denník** | Prechádzanie dní, denný súhrn, filter Všetko / Jedlá / Glykémia, rozbaľovacie detaily, úprava a odstránenie |
| **Scanner** | **Foto** (Claude odhadne jedlá, gramáž a hodnoty) · **EAN** (Open Food Facts) · **Etiketa** (Claude prečíta tabuľku na 100 g) · **Ručne** (popis → odhad cez Claude, alebo ručné zadanie). Pred uložením sa dá všetko upraviť, gramáž prepočíta hodnoty. |
| **Meranie** | Glykémia v mmol/l, kontext (nalačno, pred jedlom, po jedle, pred spaním), čas, poznámka |
| **Prehľad** | 7 / 30 / 90 dní: priemer, min, max, počet meraní, % v cieľovom rozpätí, graf denných priemerov, priemerný príjem voči cieľom |
| **Profil** | Typ diabetu, cieľové rozpätie, denné ciele, preferencie, alergie, súhlas s rozpoznávaním, export zálohy, vymazanie údajov, test servera |
| **Nákup** | Zatiaľ informačná obrazovka – príde v ďalšej verzii |

Údaje sú v telefóne v SQLite šifrovanej cez SQLCipher (náhodný kľúč v SecureStore). Bez registrácie, bez cloudu.
Na server sa posiela len fotka alebo textový popis jedla – nikdy denník, glykémia ani profil.

---

## Spustenie krok za krokom

### 1. Claude API kľúč
1. Prihlás sa na https://console.anthropic.com → **Settings › API Keys › Create Key**. Kľúč si skopíruj (zobrazí sa iba raz).
2. V **Settings › Limits** nastav mesačný limit výdavkov (napr. 10 USD) – ochrana pred zneužitím.

### 2. Aplikačný token
Vygeneruj náhodný reťazec (aspoň 24 znakov), napr. v termináli:
```
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```
Ten istý token pôjde do Vercelu aj do `mobile/eas.json`.

### 3. Backend na Verceli
1. https://vercel.com → **Add New › Project** → importuj repozitár `tomaspikna-eng/Dianeo`.
2. **Root Directory:** `server` · Framework Preset: **Other** · build nastavenia nechaj prázdne.
3. **Environment Variables:**
   - `ANTHROPIC_API_KEY` = kľúč z kroku 1
   - `APP_TOKEN` = token z kroku 2
   - voliteľne `CLAUDE_MODEL` (predvolený `claude-sonnet-5-5`; lacnejší a rýchlejší je `claude-haiku-5-5`)
4. **Deploy.** Adresa bude napr. `https://dianeo-server.vercel.app`.
5. Kontrola: otvor `https://…vercel.app/api/health` v prehliadači – má sa zobraziť *„Neplatný aplikačný token“*. To znamená, že server beží (prehliadač token neposiela).

### 4. Nastavenie aplikácie
V `mobile/eas.json` nahraď:
```json
"EXPO_PUBLIC_API_URL": "https://dianeo-server.vercel.app",
"EXPO_PUBLIC_APP_TOKEN": "token-z-kroku-2"
```
Ulož a commitni (repozitár je súkromný; token je aj tak súčasťou APK, preto nie je tajný ako API kľúč).

### 5. Zostavenie APK (Windows)
1. Nainštaluj Node.js LTS (20.19+) a Git. Stiahni repozitár: `git clone https://github.com/tomaspikna-eng/Dianeo.git`
2. Spusti `mobile\build-apk.bat`. Skript nainštaluje závislosti, zosúladí verzie s Expo SDK 54, spustí testy, prihlási ťa do Expo a spustí EAS build.
3. Po dokončení otvor odkaz na APK v telefóne a nainštaluj. **Expo Go nestačí** – nemá SQLCipher.

Ak `npx expo install --fix` zmení verzie v `package.json`, commitni zmeny aj vzniknutý `package-lock.json`.

### 6. Test na telefóne
- [ ] Aplikácia sa spustí (ak nie, zobrazí chybu šifrovania – znamená, že build nemá SQLCipher)
- [ ] Profil › Otestovať pripojenie → „Pripojené“
- [ ] Profil: nastav ciele a rozpätie glykémie, ulož
- [ ] Pridať meranie → zobrazí sa na Domove so stavom V CIELI / NAD / POD
- [ ] Scanner › Foto: súhlas → odfotiť tanier → kontrola → uložiť
- [ ] Scanner › EAN: naskenovať balený výrobok
- [ ] Scanner › Etiketa: odfotiť tabuľku nutričných hodnôt
- [ ] Scanner › Ručne: „2 rožky s maslom“ → Odhadnúť hodnoty
- [ ] Denník: rozbaliť, upraviť, odstrániť, prepnúť deň
- [ ] Prehľad: 7 / 30 / 90 dní
- [ ] Zavrieť a znova otvoriť aplikáciu – údaje ostanú

---

## Testy
```
cd mobile && npm test     # logika: prepočty, súčty, OFF, prehľad
cd server && npm test     # backend: validácia, sanitizácia, autorizácia
```

## Bezpečnosť – čo treba doriešiť pred verejným vydaním
- **Token v APK sa dá vytiahnuť.** Pred vydaním doplniť Google Play Integrity (Android) / App Attest (iOS) a limit požiadaviek zdieľaný medzi inštanciami (napr. Vercel KV / Upstash).
- Limit výdavkov v Anthropic Console je povinný.
- Zásady ochrany súkromia musia uvádzať spracovanie fotiek cez Anthropic (USA) – pozri web DIANEO › Právne informácie.
- Nutričné odhady z fotiek nie sú validované; používateľ ich vždy potvrdzuje.
- Záloha je zatiaľ len export JSON cez zdieľanie; import a automatická záloha chýbajú.

## Dátové zdroje
- Claude (Anthropic) – rozpoznávanie jedál, etikiet a popisov
- Open Food Facts – EAN kódy, licencia ODbL, https://world.openfoodfacts.org
