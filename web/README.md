# DIANEO Web 0.1.0 – uzavretý pilot

## Lokálna verzia
V GitHub Desktop: Fetch origin / Pull origin. Otvor priečinok web, spusti start-local.bat. URL http://localhost:8765. Lokálny server slúži len na notebooku. Pre mobil potrebuješ HTTPS nasadenie (Vercel). Bez Node, Expo, Gradle ani APK.

## Vercel
Import Existing Git Repository: tomaspikna-eng/Dianeo. Root Directory: web. Framework: Other. Žiadny build ani install command, statické súbory v koreňovom priečinku. Pozor: rootDirectory nesmie smerovať na dianeo-mobile-010. Frontend obsahuje iba verejný publishable key Supabase. Neposielaj tajné kľúče do GitHubu, HTML ani do četu.

## Schválený pilotný účet
Supabase Dashboard > Authentication > Users > Add user. Vytvor vlastný účet s unikátnym silným heslom; neschvaľuj cudzie účty. Po vytvorení je potrebné pridať jeho UUID do public.dianeo_pilot_members prostredníctvom správcu. RLS vyžaduje zároveň identitu aj členstvo. Verejná registrácia nie je v UI. Pred reálnymi zdravotnými údajmi over prihlásenie a odhlásenie, izoláciu účtov, zálohovanie a podmienky ochrany údajov. Relácia ostáva iba v pamäti stránky, pri obnovení je potrebné prihlásiť sa.

## Externé API
Edge Function dianeo-api je určená výhradne pre schválených testerov. Existujúce kľúče nie sú regenerované. Skopíruj pôvodné hodnoty zo svojho lokálneho Scanner Lab do Supabase Edge Function Secrets (nie do klienta):
- ANTHROPIC_API_KEY, ANTHROPIC_MODEL
- OPENAI_API_KEY, OPENAI_MODEL
- GEMINI_API_KEY, GEMINI_MODEL
- FATSECRET_CLIENT_ID, FATSECRET_CLIENT_SECRET
- voliteľne pre každý model príslušné PREFIX_INPUT_USD_PER_M a PREFIX_OUTPUT_USD_PER_M; bez sadzieb sa cena neodhaduje.

Zvoľ už overené identifikátory modelov z pôvodnej konfigurácie, nie náhodný aktuálny model. Limity na testera: 25 volaní modelov a 120 databázových vyhľadávaní za 24 h, najviac 12 volaní za minútu. API usage log obsahuje prevádzkové metriky, nie obrázky ani texty promptov. Skenovanie a odporúčania odosielajú údaje len po potvrdení. Dávkovanie liekov a liečba nie sú súčasťou aplikácie. FatSecret podmienky uloženia výsledkov a rozsah tarify treba ešte potvrdiť.

## Testy
Funkčné overenie v reálnom prehliadači, end-to-end autentifikácia, fotoaparát, externé API a presnosť výsledkov ešte nie sú potvrdené. Používaj najprv fiktívne údaje. Ručný EAN je dostupný vždy; foto detekcia EAN závisí od BarcodeDetector prehliadača. PDF export je tlačový náhľad prehliadača, vyber Uložiť ako PDF. Automatické notifikácie zatiaľ nie sú implementované.

Pôvodný React Native projekt zostáva v dianeo-mobile-010. Vlastný potravinový katalóg ostáva bez zmeny v neverejnom draft stave.
