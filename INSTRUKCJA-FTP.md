# PLX • Instalacja strony i panelu

## Co przekazać właścicielowi

Przekaż plik `PLX-www.zip` i tę instrukcję. W archiwum są pliki publiczne, kod panelu, zdjęcia oraz skany. Nie zawiera ono kont, haseł, danych z lokalnego panelu ani folderu roboczego.

## 1. Przygotowanie hostingu

- Domena powinna korzystać z HTTPS i PHP 8.2 lub nowszego z obsługą sesji, JSON i Fileinfo. Potrzebne są też działające przesyłanie plików i zapis na lokalnym dysku serwera. Panel działa bez Node.js, MySQL i GitHuba.
- Ustal u operatora rzeczywistą ścieżkę DocumentRoot domeny. Przykładowy układ wygląda tak:

```text
konto/
├── public_html/           ← DocumentRoot domeny, tu rozpakuj PLX-www.zip
│   ├── index.html
│   ├── katalog.html
│   ├── ksiazka.html
│   ├── panel.php
│   ├── admin.html
│   ├── assets/
│   └── pozostałe pliki
└── plx-private/           ← poza WWW, tu PHP zapisuje dane
```

- Folder `plx-private` ma leżeć obok katalogu publicznego. PHP musi móc w nim czytać i zapisywać pliki. Panel spróbuje utworzyć go sam. Jeśli operator na to nie pozwala, utwórz folder w panelu hostingu i nadaj dostęp użytkownikowi PHP. Nie ustawiaj uprawnień 777.
- Upewnij się, że żadna domena, subdomena ani alias WWW nie udostępnia folderu prywatnego. Każda niezależna instalacja powinna mieć osobny folder nadrzędny. Jeśli konto FTP pokazuje wyłącznie zawartość katalogu publicznego, poproś dostawcę o dostęp do katalogu prywatnego i uprawnienia dla PHP. Nie przenoś tych danych do public_html.
- Sprawdź limit miejsca i liczbę dozwolonych plików. Paczka zawiera ponad 9500 plików. Zostaw zapas na multimedia, wersje i kopie zapasowe. Przy większych filmach ustaw np. upload_max_filesize na 100M oraz post_max_size na 110M. Panel przyjmuje MP4 do 100 MB oraz JPG, PNG i WebP do 12 MB, w granicach limitu serwera.
- Wyłącz cache serwera i CDN dla panel.php oraz admin.html. Gdy serwer używa reverse proxy, PHP musi rozpoznawać połączenie HTTPS. Zalecane jest używanie szyfrowanego transferu FTPS lub SFTP, jeśli operator go oferuje.

## 2. Publikacja przez FTP

1. Zrób pełną kopię starej strony wraz z konfiguracją przekierowań. Najpierw przetestuj nową wersję na oddzielnej domenie testowej z odrębnym katalogiem prywatnym.
2. Rozpakuj archiwum na komputerze i prześlij jego zawartość z zachowaniem nazw, wielkości liter i podfolderów. Możesz również rozpakować ZIP w menedżerze plików hostingu, jeśli operator udostępnia tę opcję. Nie pozostawiaj archiwum, kopii, plików .work ani danych testowych w WWW.
3. Ustaw index.html jako dokument startowy. Sprawdź reguły starej witryny, zwłaszcza dla home.html i index.php. Nie usuwaj istniejących plików bez kopii. Przed przełączeniem domeny przetestuj stronę główną, odtwarzanie filmu, wyszukiwanie i katalog książkowy.
4. Odwiedź stronę główną przez HTTPS. Przytrzymaj Ctrl i Alt, po czym kliknij lewym przyciskiem logo PLX w stopce. Możesz też wejść na /admin.html.
5. Przy pierwszym otwarciu panelu serwer tworzy losowy kod w pliku `plx-private/aktywacja.txt`. Odczytaj go przez menedżer plików lub szyfrowany dostęp do konta. Wpisz go w panelu, podaj adres e-mail lub wybierz login złożony z 3–50 znaków (litery łacińskie, cyfry, kropka, myślnik, podkreślenie, na początku litera) i unikalne hasło o długości co najmniej 12 znaków, maksymalnie 72 bajty. Kod jest jednorazowy. Pierwsze konto zostaje administratorem.
6. Zapisz drobną zmianę do szkicu. Sprawdź podgląd, potwierdź w prywatnym oknie, że szkic jest niewidoczny, i odrzuć go. Jeśli panel pokazuje kod PHP lub błąd serwera, wstrzymaj publikację i sprawdź konfigurację PHP u operatora.

## 3. Praca w panelu

- W zakładce Produkty wybierz kartę i edytuj, duplikuj, ukrywaj lub usuwaj produkty. Przy duplikowaniu uzupełnij nowe kody. Aby zmienić zdjęcie, przeciągnij je nad pole, przesuń obraz i ustaw powiększenie suwakiem. Każda linia opisu jest osobnym punktem. Podwójne gwiazdki wyróżniają pogrubienie. W tabeli pierwszy wpis to kod lub oznaczenie wariantu. W legendzie używaj zapisu „A – liczba stopni”.
- Pole strony przy produkcie oznacza numer drukowany. W książce numer skanu jest większy o 13. Katalog książkowy pozwala zastąpić poszczególne skany i poprawić tekst do wyszukiwania. Edycja produktu nie zmienia informacji nadrukowanych na skanie.
- W Multimediach wgraj zdjęcia i filmy, a następnie przypisz je w odpowiedniej zakładce. Dotychczasowe pliki bazowe pozostają w assets. Opublikowane multimedia są zachowywane również dla poprzednich wersji.
- Zmiana nazwy działu aktualizuje katalog. Teksty promocyjne kafelków i opisy na stronie głównej można ustawić niezależnie w zakładce Strona główna.
- Szkic jest wspólny dla zespołu. Zapisz formularz przed zmianą zakładki. Podgląd pokazuje zapisany szkic. Odrzucenie usuwa wszystkie oczekujące zmiany. Przy konflikcie zapisu zachowaj własne wpisy, odśwież panel i uwzględnij nowsze dane.
- Administrator publikuje cały szkic. Redaktor może przygotowywać zmiany. Ustawienia kont wchodzą w życie od razu. Sesja wygasa po godzinie bezczynności w API. Po 8 błędnych próbach logowania z jednego adresu IP blokada trwa do 15 minut.
- Historia przechowuje stany przed 20 ostatnimi publikacjami. Przywrócenie zastępuje wspólny szkic. Sprawdź go i kliknij Opublikuj, aby cofnąć publiczne zmiany. Historia nie przywraca kont.
- Usunięcie lub ukrycie produktu usuwa go z prezentacji katalogu. Oryginalne publiczne pliki JS, zdjęcia oraz skany pozostają dostępne. Do katalogu nie wpisuj informacji poufnych.

## 4. Kopie i aktualizacje

Wykonuj regularne kopie obu katalogów, w tym plx-private z kontami, historią, szkicami i wgranymi multimediami. Przechowuj je poza WWW. Nowe treści zapisują się w prywatnych plikach JSON na serwerze i są nakładane na bazowy katalog. Kolejne zmiany w panelu nie aktualizują oryginalnego ZIP, repozytorium ani lokalnego CSV. Po instalacji właściciel może publikować z przeglądarki bez ponownego używania FTP. Przed aktualizacją plików witryny zachowaj prywatny katalog i identyfikatory produktów oraz sprawdź zgodność z dotychczasową treścią.

## 5. Próba lokalna na komputerze autora

Uruchom `Uruchom-panel.cmd` z katalogu projektu obok ZIP. Skrypt korzysta z PHP w C:\xampp\php i rozpakowuje paczkę do .work\podglad\www. Gdy serwer wystartuje, otwórz http://127.0.0.1:18875/index.html i użyj skrótu na logo. Kod pierwszego uruchomienia pojawi się w .work\podglad\plx-private\aktywacja.txt. Zamknięcie okna serwera kończy próbę. Lokalny panel ma osobne konta i treści, które nie trafiają do paczki dla właściciela. Dwuklik w sam index.html pozwala oglądać bazową stronę bez panelu.
