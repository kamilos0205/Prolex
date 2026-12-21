# PLX Grupa

Otwórz `index.html` w przeglądarce. Strona działa bez instalowania pakietów. Pliki do publikacji są w `PLX-www.zip`. Panel wymaga HTTPS i PHP 8.2+ z prywatnym katalogiem na dane. Instrukcja wdrożenia znajduje się w [INSTRUKCJA-FTP.md](INSTRUKCJA-FTP.md). Do testu lokalnego użyj Uruchom-panel.cmd z paczką ZIP obok. Ustaw `index.html` jako dokument startowy. Folder roboczy `.work` zawiera kopie pierwotnych plików, materiały źródłowe, narzędzia i testy. Nie należy go publikować.

## Katalog

- `katalog.html` wyświetla karty z pliku `baza.js`. Każdy rekord zawiera nazwę, kody, ścieżkę bez rozszerzenia, numer skanu, współrzędne fragmentu skanu oraz identyfikator oryginalnej karty w `produkty.js`.
- `produkty.js` zawiera 4515 kart ze zdjęciami, opisami i tabelami. Zachowano 52 oryginalne opisy i tabele. Pozostałe wpisy powstały na podstawie danych z książki, rozpoznawania tekstu i opisów zastosowań według typu produktu. Dla kart bez dawnego identyfikatora kluczem jest numer pozycji PLX. Przed złożeniem zamówienia należy sprawdzić aktualną specyfikację i dostępność w PLX.
- W `assets/produkty` są 62 foldery tematyczne. Każda karta ma kwadratowy PNG i mniejszą miniaturę WebP. Przykładowo `01/003-01-drabina-aluminiowa-uniwersalna-1-czesciowa.png` oznacza grupę 01, drukowaną stronę 3 i pierwszą kartę na tej stronie. Numer pozycji służy wyłącznie do identyfikacji karty w projekcie. Nie jest kodem handlowym.
- `ksiazka.html` korzysta z 490 skanów w `assets/ksiazka` oraz warstwy tekstowej w `indeks.js`. Drukowana numeracja rozpoczyna się od skanu 14. Przykładowo `ksiazka.html?s=16` otwiera stronę 3. Nawigacja działa także strzałkami. Kody i opisy importowano automatycznie, z ręcznymi poprawkami. Pozycje z wariantami mogą mieć wspólne zdjęcie. Możliwe są błędy nazw, kadrowania lub przypisania kodu. Skany zachowują oryginalny układ.
- `spis-produktow.csv` jest wykazem pomocniczym do kontroli zdjęć i nazw. Zmiany w tym pliku nie aktualizują strony. Wiersze bez kodów dotyczą systemu kanałów, ekspozycji i wentylatorów na zamówienie.
- Parametry katalogu obejmują `?dzial=1`, `?grupa=1`, `?q=drabina`, `?produkt=003-01` i `?skan=16`. Zachowaj identyfikatory przy podmianie zdjęć. Wymień oba pliki obrazu o tej samej nazwie.

## Kontakt

Formularz na stronie głównej otwiera wiadomość do działu zamówień w aplikacji pocztowej. Wysyłkę zatwierdza klient. Sklep B2B działa w zewnętrznym serwisie PLX.

## Materiały

- [PLX Grupa](https://www.plx.com.pl/home.html) – dane firmy, zdjęcie floty i informacje o skali działalności.
- [Katalog książkowy PLX](https://www.plx.com.pl/files/Filpbook3.html) – źródło skanów, indeksu, nazw i fotografii.
- [Sklep PLX B2B](https://b2b.plx.com.pl/) – zewnętrzny serwis handlowy.
- Tailwind CSS z oryginalnego CDN, Inter i Lucide są dołączone lokalnie z licencjami w folderze `assets`.

## Testy

W środowisku roboczym `node .work/restore.cjs` sprawdza główne przepływy w lokalnym Chrome. `python .work/verify.py` sprawdza pliki graficzne i aktualizuje CSV. `python .work/verify.py zip` tworzy paczkę z plików witryny i sprawdza jej integralność. Ponowne uruchomienie skryptów importu może nadpisać ręczne korekty.
