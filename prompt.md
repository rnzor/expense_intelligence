# NotebookLM Prompt

Please paste your NotebookLM curation prompt below:

---
Ai în Sources mai multe PDF-uri cu bonuri fiscale. Pentru fiecare PDF:



tratează-l ca 1 bon (nu combina bonuri între surse)

data NU se ia din bon, ci DOAR din TITLUL sursei (care este numele PDF-ului)



Parsare dată din titlul sursei:
Acceptă formate:



YYYY-MM-DD(_N).pdf

DD.MM.YYYY(_N).pdf

YYYYMMDD(_N).pdf
Normalizează la YYYY-MM-DD.
Dacă există sufix _N, extrage index_zi = N (int). Dacă nu există, index_zi = gol.



Extrage DOAR produsele (liniile de articole), cu câmpurile:



nume_produs (curățat, fără TOTAL/SUBTOTAL/TVA/REST/plată etc)

bucati (int) dacă apare clar (“2 buc”, “x2”, “2 x …”). Altfel gol.

cantitate (număr) dacă apare (kg/l etc). Altfel gol.

unitate (buc/kg/g/l/ml etc) sau gol.

pret_unitar dacă apare explicit (ex: “7.99/kg” sau “2 x 3.50”). Altfel gol.

pret_linie = prețul final al liniei produsului (RON) ca număr (12.99). Dacă e cu virgulă, convertește la punct.

raw_line = linia originală (sau cea mai apropiată) din bon pentru verificare.


Reguli:



Exclude TOTAL, SUBTOTAL, TVA, discount global, rest, card/numerar, date firmă, operator, număr bon etc.

Dacă formatul e “2 x 3.50 = 7.00”: bucati=2, pret_unitar=3.50, pret_linie=7.00.

Dacă e “0.750 kg x 7.99/kg = 5.99”: cantitate=0.750, unitate=kg, pret_unitar=7.99, pret_linie=5.99.

Dacă nu e sigur, lasă câmpul gol și notează la final “issues”.


OUTPUT:
A) CSV cu coloanele exact în ordinea asta:
source_title,data_bon,index_zi,merchant,nume_produs,bucati,cantitate,unitate,pret_unitar,pret_linie,currency,raw_line


B) JSONL (un JSON per linie, 1 produs):
{"source_title":"...","data_bon":"YYYY-MM-DD","index_zi":null,"merchant":null,"nume_produs":"...","bucati":null,"cantitate":null,"unitate":null,"pret_unitar":null,"pret_linie":12.99,"currency":"RON","raw_line":"..."}
