# Mahlzeitenvorschau und Rezeptbilder

- Essen zeigt eine pro Profil gespeicherte Auswahl für Frühstück, Mittagessen, Abendessen und Snacks.
- Karten zeigen die eigene Portion passend zum verbleibenden Mahlzeitenbudget des ausgewählten Tages, einschließlich Kalorien und Makronährstoffen.
- Der Eiweißfilter (30/40/50/60 g) und die Eiweißsortierung verwenden die tatsächliche Vorschauportion.
- Karte und Kochansicht verwenden cookPeople und die gespeicherte Rezeptfassung eines vorhandenen Plans. Beim Öffnen werden Tag und Mahlzeit übernommen; alte Kochentwürfe überschreiben diese Auswahl nicht.
- Volle Referenzportionen sind nur auf ausdrückliche Auswahl aktiv. Die Kopfwerte in der Kochansicht zeigen die aktuelle eigene Portion.
- 30 zugeordnete, KI-generierte Servierbilder sind als CSS-Bildausschnitte eingebunden. Eigene Fotos haben Vorrang. Bilder sind in Rezeptkarten, Details, Küchen-Auswahl und iPad-Kochbuch vorhanden und werden offline vorgeladen.
- Rohgewichte, Zutaten und feste Nährwertreferenzen der 30 Rezepte wurden nicht verändert.

## Prüfung

`node test_meal_preview.cjs`: 30 Rezepte × 2 Profile × 4 Mahlzeiten × 3 Budgetzustände (720 Kombinationen); identische Karten-/Kochwerte, gespeicherte Zutatenfassung, explizite volle Portion, 30 Bildpositionen, Vorrang eigener Fotos und unveränderte Rezeptdaten.

`node test_high_protein.cjs`: bestehende Prüfungen zu 30 Rezepten, sechs Quellenprofilen, >60-g-Referenzfilter, Rohgewicht-Idempotenz, Skalierung, gespeicherten Plänen, ganzen Eiern und isolierten Zutatenänderungen erfolgreich.

Service-Worker: itogo-v87-meal-preview-images. Lokale Nutzerdaten werden nicht gelöscht.

## Normale Portionen und Kombinationen (v89)

- Neue Portionen werden automatisch höchstens auf eine Rezeptportion berechnet; kleinere verfügbare Budgets verkleinern die Portion. Eine ausdrücklich gewählte volle Referenzportion bleibt möglich.
- Neue Planungen aus der Kochansicht speichern exakt die angezeigten Portionen als Zutaten-/Mengenfassung.
- Bereits geplante Teller reservieren Kalorien und Eiweiß. Verknüpfte Ernährungseinträge werden nicht zusätzlich als offener Plan gezählt. Zusätzliche Boxen gelten nicht als zweite heutige Mahlzeit.
- Der Mahlzeitenvorschlag verwendet den normalen Anteil des gespeicherten Eiweißziels für die Mahlzeit und zieht bereits gegessene/geplante Teller ab. Fehlende frühere Einträge führen nicht zu einem erhöhten Nachholziel für das Abendessen. Persönliche Tagesziele bleiben bestehen.
- Hauptgericht höchstens eine Rezeptportion, zusätzlich bis zu 200 g Zutatenmenge Salat und bei Bedarf bis zu 200 g / 180 kcal eines vorhandenen, überwiegend aus Quark/Skyr/Hüttenkäse bestehenden Rezepts ohne Fleisch, Fisch oder getrennte Eikomponenten. Diese Grenzen sind Gestaltungsregeln für kleine Ergänzungen und keine medizinischen Empfehlungen.
- Vorschläge zeigen Eiweißlücke, kombinierte Nährwerte und Tagesbilanz einschließlich bestehender Pläne. Ein nicht erreichbares Ziel wird als Lücke angezeigt.
- Übernehmen erstellt einzelne Hauptgericht-/Beilagen-/Dessert-Pläne für die aktuelle Person mit fixen Mengen. Die vorhandene Einkaufslistenfunktion aggregiert deren Rohzutaten.
- Vor Übernahme werden das aktuelle Budget und doppelte Gerichte erneut geprüft. Bestehende gespeicherte Pläne werden nicht überschrieben.
- `node tests/meal-planning.cjs` prüft 2.614 begrenzte Kombinationen sowie normale Shake-Portionen, Nährwertsummen, gespeicherte Faktoren, doppelte Klicks, veraltete Vorschläge, Haushaltszuordnung und doppelte Anrechnung gegessener Pläne.
- Bestehende High-Protein- und 720 Portionsvorschau-Prüfungen ebenfalls erfolgreich; Rezeptdaten unverändert.
