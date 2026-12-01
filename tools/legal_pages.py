"""Generuje statické právne stránky GLYMEQ do web/. Spustenie: python3 tools/legal_pages.py"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
VERSION = "2026-12-01"
EFFECTIVE = "1. decembra 2026"

index = (WEB / "index.html").read_text()
head = index[: index.find("</head>")]
head = re.sub(r"<title>.*?</title>", "<title>{title}</title>", head)
head = head.replace('<link rel="manifest" href="manifest.webmanifest">', "")
mark = re.search(r'<svg class="mark".*?</svg>', index, flags=re.S).group(0)

OPERATOR = """<section class="card legal-box"><h2>Prevádzkovateľ</h2>
<p><b>Tomáš Pikna – IRON CODE</b><br>Kvetná ulica 953/15, 971 01 Prievidza<br>IČO: 37012665<br>
Zapísaný v Živnostenskom registri Okresného úradu Prievidza, č. 307-14102<br>
E-mail: <a href="mailto:info@ironcode.site">info@ironcode.site</a> · Telefón: +421 919 036 062<br>
Web: <a href="https://ironcode.site/" rel="noopener">ironcode.site</a></p></section>"""

PRIVACY = f"""
<h1>Zásady ochrany osobných údajov</h1>
<p class="muted">Verzia {VERSION} · účinné od {EFFECTIVE}</p>
<p>GLYMEQ je osobný denník stravy, glykémie a ďalších hodnôt. Tieto zásady vysvetľujú, aké údaje spracúvame, prečo, komu ich poskytujeme a aké máš práva podľa nariadenia (EÚ) 2016/679 (GDPR) a zákona č. 18/2018 Z. z.</p>
{OPERATOR}
<h2>Aké údaje spracúvame a prečo</h2>
<div class="table-wrap"><table>
<thead><tr><th>Údaje</th><th>Účel</th><th>Právny základ</th><th>Ako dlho</th></tr></thead>
<tbody>
<tr><td>E-mail, heslo (uložené iba ako bezpečný odtlačok), zobrazované meno</td><td>vytvorenie a správa účtu, prihlásenie</td><td>plnenie zmluvy – čl. 6 ods. 1 písm. b) GDPR</td><td>počas existencie účtu</td></tr>
<tr><td>Údaje o zdraví a životospráve: glykémia, inzulín, krvný tlak a pulz, výška, hmotnosť, vek, typ diabetu, strava a fotografie jedla, alergie, intolerancie a stravovacie preferencie, ciele</td><td>vedenie tvojho denníka, prehľady, výpisy a výživové odporúčania</td><td>tvoj výslovný súhlas – čl. 6 ods. 1 písm. a) a čl. 9 ods. 2 písm. a) GDPR</td><td>do odvolania súhlasu alebo zmazania účtu</td></tr>
<tr><td>Záznam o udelení súhlasov (čas, verzia textu)</td><td>preukázanie súhlasu</td><td>právna povinnosť – čl. 7 ods. 1 GDPR</td><td>počas existencie účtu</td></tr>
<tr><td>Predplatné ULTRA: stav a obdobie predplatného, mena, identifikátor zákazníka v Stripe, súhlas so začatím služby</td><td>poskytovanie predplatného, fakturácia</td><td>plnenie zmluvy – čl. 6 ods. 1 písm. b) GDPR; účtovné doklady – právna povinnosť – čl. 6 ods. 1 písm. c) GDPR</td><td>počas predplatného; účtovné doklady 10 rokov</td></tr>
<tr><td>Technické záznamy: IP adresa, čas prístupu, chybové hlásenia, počty volaní AI</td><td>bezpečnosť, prevádzka, ochrana pred zneužitím</td><td>oprávnený záujem – čl. 6 ods. 1 písm. f) GDPR</td><td>najviac 90 dní, počty volaní počas existencie účtu</td></tr>
</tbody></table></div>
<p>Poskytnutie údajov je dobrovoľné. Bez súhlasu so spracúvaním údajov o zdraví však denník nemôže fungovať, preto je podmienkou vytvorenia účtu.</p>

<h2>Umelá inteligencia</h2>
<p>Keď odfotíš jedlo, etiketu, zadáš EAN alebo opíšeš jedlo, fotografiu alebo text pošleme službe Claude (Anthropic) na odhad nutričných hodnôt. Pri návrhu reportu, jedálnička alebo nákupu posielame súhrny stravy, nutričné ciele, alergie, intolerancie a preferencie. Meno, e-mail, glykémiu, inzulín ani typ diabetu do AI neposielame. Pred každým odoslaním ťa aplikácia požiada o potvrdenie.</p>
<p>Anthropic tieto údaje nepoužíva na trénovanie modelov. Výsledok AI je iba odhad, ktorý pred uložením skontroluješ. AI o tebe nerobí žiadne automatizované rozhodnutia s právnymi ani podobne závažnými účinkami.</p>

<h2>Komu údaje poskytujeme</h2>
<p>Údaje nepredávame a nepoužívame na reklamu. Spracúvajú ich iba títo sprostredkovatelia na základe zmluvy o spracúvaní údajov:</p>
<ul>
<li><b>Supabase</b> – databáza a prihlásenie; údaje sú uložené v EÚ (Írsko).</li>
<li><b>Anthropic</b> (zmluvný partner Anthropic Ireland, Ltd.) – analýza jedla a výživové návrhy; spracúvanie aj v USA.</li>
<li><b>Stripe</b> (Stripe Payments Europe, Ltd., Írsko) – spracovanie platieb za ULTRA; údaje o platobnej karte vidí iba Stripe, nie my.</li>
<li><b>Vercel</b> a <b>GitHub</b> (GitHub Pages) – hosting webovej aplikácie; vidia iba technické údaje o prístupe (IP adresa), nie obsah denníka.</li>
</ul>
<p>Pri prenose do USA sa uplatňuje rámec ochrany údajov EÚ – USA alebo štandardné zmluvné doložky schválené Európskou komisiou.</p>

<h2>Cookies a úložisko v prehliadači</h2>
<p>Používame iba nevyhnutné úložisko prehliadača na prihlásenie (ak zvolíš „Zapamätať prihlásenie“) a na tvoje nastavenia. Nepoužívame analytické, reklamné ani sledovacie cookies a nenačítavame obsah z cudzích serverov (písma sú uložené priamo v aplikácii).</p>

<h2>Tvoje práva</h2>
<ul>
<li><b>Prístup a prenosnosť</b> – v profile cez „Stiahnuť moje údaje“ získaš všetky svoje údaje v súbore JSON.</li>
<li><b>Oprava</b> – údaje môžeš kedykoľvek upraviť priamo v aplikácii.</li>
<li><b>Vymazanie a odvolanie súhlasu</b> – v profile cez „Zmazať účet a všetky údaje“. Odvolanie súhlasu nemá vplyv na zákonnosť spracúvania pred jeho odvolaním.</li>
<li><b>Obmedzenie spracúvania a námietka</b> – napíš na <a href="mailto:info@ironcode.site">info@ironcode.site</a>.</li>
</ul>
<p>Na žiadosti odpovieme bez zbytočného odkladu, najneskôr do 1 mesiaca. Máš právo podať návrh na začatie konania na <b>Úrade na ochranu osobných údajov SR</b>, Hraničná 12, 820 07 Bratislava, <a href="https://dataprotection.gov.sk" rel="noopener">dataprotection.gov.sk</a>.</p>

<h2>Bezpečnosť</h2>
<p>Komunikácia je šifrovaná (HTTPS), databáza je šifrovaná a k záznamom má prístup iba vlastník účtu (pravidlá na úrovni riadkov databázy). Správcovské účty sú chránené dvojfaktorovým overením. Pri porušení ochrany údajov postupujeme podľa čl. 33 a 34 GDPR.</p>

<h2>Vek</h2>
<p>GLYMEQ je určený osobám starším ako 16 rokov.</p>

<h2>Zmeny zásad</h2>
<p>O podstatných zmenách ťa upozorníme v aplikácii. Ak sa zmení rozsah spracúvania údajov o zdraví, požiadame o nový súhlas.</p>
"""

TERMS = f"""
<h1>Podmienky používania</h1>
<p class="muted">Verzia {VERSION} · účinné od {EFFECTIVE}</p>
{OPERATOR}
<section class="card legal-box warn"><h2>Zdravotné upozornenie</h2>
<p>GLYMEQ je denník a pomocník pri stravovaní, <b>nie zdravotnícka pomôcka</b>. Neurčuje dávky inzulínu ani iných liekov, nestanovuje diagnózu a nenahrádza glukomer, senzor ani lekára. Odhady živín z umelej inteligencie môžu byť nepresné. Pri nízkej alebo vysokej glykémii postupuj podľa pokynov svojho lekára, v núdzi volaj <b>112</b> alebo <b>155</b>.</p></section>
<ol class="legal-list">
<li><b>Služba.</b> GLYMEQ je osobný denník na zaznamenávanie stravy, glykémie, inzulínu a ďalších hodnôt s všeobecnými odporúčaniami k životospráve. Nie je zdravotníckou pomôckou podľa nariadenia (EÚ) 2017/745, neslúži na diagnostiku, liečbu ani na určovanie dávok liekov a nenahrádza odporúčania lekára.</li>
<li><b>Účet.</b> Na používanie potrebuješ účet a musíš mať viac ako 16 rokov. Účty aktivuje prevádzkovateľ postupne. Za utajenie hesla zodpovedáš ty. Účet môžeš kedykoľvek zrušiť v profile.</li>
<li><b>Cena a predplatné.</b> Základná verzia je bezplatná. GLYMEQ ULTRA je predplatné za 1,99 € mesačne alebo 23,88 € ročne, v iných menách podľa cenníka zobrazeného pred platbou; ceny sú vrátane DPH. Predplatné sa automaticky obnovuje na rovnaké obdobie, kým ho nezrušíš. Zrušiť ho môžeš kedykoľvek v profile cez „Spravovať predplatné“; ULTRA ostane aktívne do konca zaplateného obdobia. Platby spracúva Stripe.</li>
<li><b>Odstúpenie od zmluvy.</b> Ako spotrebiteľ môžeš od zmluvy odstúpiť do 14 dní od jej uzavretia. Ak pred zaplatením výslovne požiadaš o začatie poskytovania ULTRA ihneď a potvrdíš, že berieš na vedomie stratu práva na odstúpenie, toto právo zaniká v rozsahu, ktorý umožňuje zákon č. 108/2024 Z. z. o ochrane spotrebiteľa.</li>
<li><b>Umelá inteligencia.</b> Hodnoty živín z fotografie, etikety, EAN alebo opisu a návrhy jedálnička sú odhady umelej inteligencie a môžu byť nepresné alebo neúplné. Pred uložením ich skontroluj, pri alergénoch vždy over etiketu výrobku.</li>
<li><b>Vývoj služby.</b> Funkcie sa môžu zlepšovať a meniť a služba môže byť dočasne nedostupná. O podstatných zmenách platených funkcií ťa vopred upozorníme. Odporúčame pravidelne si sťahovať svoje údaje.</li>
<li><b>Zodpovednosť.</b> Prevádzkovateľ nezodpovedá za zdravotné rozhodnutia urobené podľa údajov, odhadov alebo odporúčaní v aplikácii ani za dočasnú nedostupnosť služby. Toto obmedzenie sa nevzťahuje na škodu spôsobenú úmyselne alebo z hrubej nedbanlivosti, na škodu na zdraví a na práva spotrebiteľa, ktoré nemožno zmluvne vylúčiť.</li>
<li><b>Zakázané použitie.</b> Je zakázané pokúšať sa o prístup k cudzím účtom, narúšať alebo preťažovať službu a automatizovane ju zahlcovať. Pri porušení môže prevádzkovateľ účet zablokovať.</li>
<li><b>Osobné údaje.</b> Spracúvanie osobných údajov upravujú <a href="ochrana-osobnych-udajov.html">Zásady ochrany osobných údajov</a>.</li>
<li><b>Zmeny podmienok.</b> O zmenách ťa upozorníme v aplikácii aspoň 14 dní vopred. Ak so zmenou nesúhlasíš, môžeš účet zrušiť.</li>
<li><b>Sťažnosti a spory.</b> Sťažnosti posielaj na <a href="mailto:info@ironcode.site">info@ironcode.site</a>; vybavíme ich najneskôr do 30 dní. Spotrebiteľ môže na alternatívne riešenie sporu využiť Slovenskú obchodnú inšpekciu (<a href="https://www.soi.sk" rel="noopener">soi.sk</a>). Tieto podmienky sa riadia právom Slovenskej republiky; zákonné práva spotrebiteľa tým nie sú dotknuté.</li>
</ol>
"""

def page(fname, title, body):
    import re as _re
    heads = ["Údaje", "Účel", "Právny základ", "Ako dlho"]
    def lab(m):
        cells = _re.findall(r"<td>(.*?)</td>", m.group(0), flags=_re.S)
        return "<tr>" + "".join(f'<td data-l="{heads[i]}">{c}</td>' for i, c in enumerate(cells)) + "</tr>"
    body = _re.sub(r"<tr><td>.*?</tr>", lab, body, flags=_re.S)
    html = (head.format(title=title) + "<script src=\"i18n.js?v=3\"></script></head>\n<body class=\"legal-page\"><div class=\"lang-corner\" data-lang-slot></div><main class=\"legal\">"
            f"<a class=\"brand legal-brand\" href=\"./\">{mark}GLYME<span class=\"bq\">Q</span></a>"
            + body +
            "<p class=\"legal-nav\"><a href=\"./\">← Späť do GLYMEQ</a> · <a href=\"ochrana-osobnych-udajov.html\">Ochrana osobných údajov</a> · <a href=\"podmienky-pouzivania.html\">Podmienky používania</a></p>"
            "</main></body></html>\n")
    (WEB / fname).write_text(html)

page("ochrana-osobnych-udajov.html", "GLYMEQ · Ochrana osobných údajov", PRIVACY)
page("podmienky-pouzivania.html", "GLYMEQ · Podmienky používania", TERMS)
print("ok", VERSION)
