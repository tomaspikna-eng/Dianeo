# Pripomienky — odložená aktivácia

Stav: databázová podpora nasadená, používateľské rozhranie a doručovanie vypnuté počas webového pilotu. Neexistuje plánovač, push registrácia ani automatické odosielanie.

## Konfigurácia
`public.dianeo_reminders`: vlastník, typ (glucose, insulin, food, pressure), voliteľný názov, miestny čas, IANA časové pásmo, dni v týždni (bitová maska Po–Ne), predstih v minútach (0–1440, predvolene 15), enabled (predvolene false). Viaceré pripomienky rovnakého typu sú povolené. RLS obmedzuje prístup na vlastné záznamy schválených používateľov.

## Aktivácia po schválení mobilnej verzie
- Až po explicitnom pokyne vlastníka projektu pridať UI do profilu a povoliť natívne notifikácie; samotná publikácia v obchode nesmie automaticky zapnúť doručovanie.
- Používateľ si vyberá typ, čas, predstih, dni, prípadne viac časov denne. Tlak dostupný len pri aktivovanom module. Žiadne prednastavené časy podávania inzulínu.
- Zvoliť natívny plánovač podľa výslednej Android/iOS architektúry, ošetriť oprávnenia, časové pásma a zmenu letného času, duplicity, obnovenie po reštarte a zrušenie po vypnutí modulu/odhlásení.
- Odloženie a zrušenie konkrétnej pripomienky po jednoznačne priradenom zázname; pri inzulíne nesmie ľubovoľný záznam inej dávky alebo iného inzulínu zrušiť pripomienku.
- Notifikácia pripomína používateľom nastavenú udalosť; neurčuje dávku, nenahrádza liečebný plán ani zdravotný alarm. Predvolene neodhaľovať zdravotné údaje na uzamknutej obrazovke.
- Pred aktiváciou overiť na reálnych zariadeniach doručenie, odloženie, zrušenie, prístupové práva a správanie offline. 

Existujúca obrazovka Notifikácie v pilotnom webe zostáva bez zmeny.
