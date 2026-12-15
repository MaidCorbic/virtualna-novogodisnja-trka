(() => {
  "use strict";
  const translations = {
    "Sačuvaj kod i token na sigurnom mjestu. Token se prikazuje samo jednom i organizator ga ne može ponovo prikazati. Potreban je za provjeru statusa; aktivnosti možeš prijavljivati i jednokratnom potvrdom e-maila.":["Save your code and token in a safe place. The token is shown only once and cannot be displayed again by the organiser. It is required to check your status; you can submit activities using one-time email verification.","Bewahre Code und Token sicher auf. Der Token wird nur einmal angezeigt und kann vom Veranstalter nicht erneut angezeigt werden. Er wird zur Statusprüfung benötigt; Aktivitäten kannst du auch mit einer einmaligen E-Mail-Bestätigung melden."],
    "Čuvaj ove podatke privatno. Token se prikazuje samo jednom i potreban je za provjeru statusa. Aktivnosti možeš prijavljivati i jednokratnom potvrdom e-maila.":["Keep these details private. The token is shown only once and is required to check your status. You can also submit activities using one-time email verification.","Bewahre diese Daten privat auf. Der Token wird nur einmal angezeigt und ist zur Statusprüfung erforderlich. Aktivitäten kannst du auch mit einer einmaligen E-Mail-Bestätigung melden."],

    "Potvrdi e-mail ili unesi kod i token, pa dodaj podatke o aktivnosti.":["Verify your email or enter your code and token, then add your activity details.","Bestätige deine E-Mail oder gib Code und Token ein und ergänze anschließend deine Aktivitätsdaten."],
    "Pristupni token je privatan — ne dijeli ga i ne objavljuj. Potreban je za provjeru statusa; aktivnosti možeš prijavljivati i jednokratnom potvrdom e-maila.":["Your access token is private — do not share or publish it. It is required to check your status; you can also submit activities using one-time email verification.","Dein Zugangstoken ist privat – teile oder veröffentliche ihn nicht. Du benötigst ihn zur Statusprüfung; Aktivitäten kannst du auch mit einer einmaligen E-Mail-Bestätigung melden."],
    "Čuvaj ove podatke privatno. Token se prikazuje samo jednom i potreban je za provjeru statusa. Aktivnosti možeš prijavljivati i jednokratnom potvrdom e-maila.":["Keep these details private. The token is shown only once and is required to check your status. You can also submit activities using one-time email verification.","Bewahre diese Daten privat auf. Der Token wird nur einmal angezeigt und ist zur Statusprüfung erforderlich. Aktivitäten kannst du auch mit einer einmaligen E-Mail-Bestätigung melden."],

    "Nemam kod ni token":["I don’t have a code or token","Ich habe keinen Code und kein Token"],
    "Unesi e-mail adresu koju si koristio/la prilikom registracije. Poslat ćemo ti jednokratni kod za potvrdu.":["Enter the email address you used to register. We’ll send you a one-time verification code.","Gib die E-Mail-Adresse ein, die du bei der Registrierung verwendet hast. Wir senden dir einen einmaligen Bestätigungscode."],
    "E-MAIL ADRESA ZA REGISTRACIJU *":["REGISTRATION EMAIL ADDRESS *","E-MAIL-ADRESSE DER REGISTRIERUNG *"],
    "POŠALJI KOD NA E-MAIL":["SEND CODE BY EMAIL","CODE PER E-MAIL SENDEN"],
    "ŠESTOCIFRENI KOD IZ E-MAILA *":["SIX-DIGIT EMAIL CODE *","SECHSSTELLIGER E-MAIL-CODE *"],
    "POTVRDI E-MAIL":["VERIFY EMAIL","E-MAIL BESTÄTIGEN"],
    "Kod važi 10 minuta i može se iskoristiti samo jednom.":["The code is valid for 10 minutes and can only be used once.","Der Code ist 10 Minuten gültig und kann nur einmal verwendet werden."],
    "Već imam učesnički kod i pristupni token":["I already have my participant code and access token","Ich habe bereits meinen Teilnahmecode und Zugangstoken"],
    "Potvrdi e-mail adresu ili otvori opciju za kod i token.":["Verify your email address or open the code and token option.","Bestätige deine E-Mail-Adresse oder öffne die Option für Code und Token."],
    "Koristiš postojeći kod i token. E-mail potvrda nije potrebna.":["You are using your existing code and token. Email verification is not required.","Du verwendest deinen bestehenden Code und Token. Eine E-Mail-Bestätigung ist nicht erforderlich."],
    "Unesi registrovani e-mail i zatraži jednokratni kod.":["Enter your registered email and request a one-time code.","Gib deine registrierte E-Mail-Adresse ein und fordere einen einmaligen Code an."],
    "Šaljemo kod na registrovanu e-mail adresu…":["Sending a code to the registered email address…","Wir senden einen Code an die registrierte E-Mail-Adresse…"],
    "Provjeravamo kod…":["Verifying the code…","Code wird überprüft…"],
    "Unesi šestocifreni kod iz e-maila.":["Enter the six-digit code from the email.","Gib den sechsstelligen Code aus der E-Mail ein."],
    "E-mail je potvrđen. Sada možeš nastaviti s prijavom aktivnosti.":["Email verified. You can now continue with your activity submission.","E-Mail bestätigt. Du kannst jetzt mit deiner Aktivitätsmeldung fortfahren."],
    "Kod trenutno nije moguće poslati.":["The code cannot be sent right now.","Der Code kann derzeit nicht gesendet werden."],
    "Kod nije moguće potvrditi.":["The code could not be verified.","Der Code konnte nicht bestätigt werden."],
    "Ako postoji odobrena prijava s ovom e-mail adresom, poslat ćemo jednokratni kod. Provjeri i neželjenu poštu.":["If an approved registration exists for this email address, we’ll send a one-time code. Check your spam folder too.","Wenn eine genehmigte Anmeldung mit dieser E-Mail-Adresse existiert, senden wir einen einmaligen Code. Prüfe auch den Spam-Ordner."],
    "Ako postoji odobrena prijava s ovom adresom, kod je poslan. Provjeri i neželjenu poštu.":["If an approved registration exists for this address, the code has been sent. Check your spam folder too.","Wenn eine genehmigte Anmeldung mit dieser Adresse existiert, wurde der Code gesendet. Prüfe auch den Spam-Ordner."],

    "Poredak":["Leaderboard","Rangliste"],
    "Pristupačnost":["Accessibility","Barrierefreiheit"],
    "Podešavanja prikaza":["Display settings","Anzeigeeinstellungen"],
    "Prilagodi prikaz svojim potrebama. Postavke se pamte na ovom uređaju.":["Adjust the display to your needs. Settings are saved on this device.","Passe die Darstellung deinen Bedürfnissen an. Die Einstellungen werden auf diesem Gerät gespeichert."],
    "Veći tekst":["Larger text","Größerer Text"],
    "Visoki kontrast":["High contrast","Hoher Kontrast"],
    "Podvuci linkove":["Underline links","Links unterstreichen"],
    "Smanji animacije":["Reduce animations","Animationen reduzieren"],
    "Povećaj razmak teksta":["Increase text spacing","Textabstände vergrößern"],
    "Jednostavan font za čitanje":["Simple reading font","Gut lesbare Schrift"],
    "Naglašen fokus tastature":["Enhanced keyboard focus","Deutlich sichtbarer Tastaturfokus"],
    "Poravnaj tekst lijevo":["Align text left","Text linksbündig ausrichten"],
    "Pročitao/la sam politiku privatnosti i upoznat/a sam s obradom podataka potrebnom za organizaciju događaja. *":["I have read the privacy notice and understand the data processing required to organise the event. *","Ich habe die Datenschutzhinweise gelesen und bin über die für die Organisation der Veranstaltung erforderliche Datenverarbeitung informiert. *"],
    "Učešće je namijenjeno osobama od 18 godina naviše. Obrazac traži samopotvrdu punoljetnosti, a server odbija prijave bez nje. Ova potvrda nije nezavisna provjera dobi; organizator mora procijeniti da li je potrebna dodatna verifikacija prije otvaranja prijava.":["Participation is intended for adults aged 18 and over. The form requires an adult self-declaration, and the server rejects registrations without it. This declaration is not independent age verification; the organiser must decide whether additional verification is needed before registration opens.","Die Teilnahme ist für Erwachsene ab 18 Jahren vorgesehen. Das Formular verlangt eine Selbstauskunft zur Volljährigkeit; der Server lehnt Anmeldungen ohne diese Bestätigung ab. Diese Erklärung ist keine unabhängige Altersprüfung. Der Veranstalter muss vor Freischaltung der Anmeldung entscheiden, ob eine zusätzliche Überprüfung erforderlich ist."],
    "Prijava je namijenjena punoljetnim osobama (18+). Potvrda punoljetnosti je obavezna, ali ne predstavlja nezavisnu provjeru dobi.":["Registration is intended for adults aged 18 and over. Adult confirmation is required, but it is not independent age verification.","Die Anmeldung ist für Erwachsene ab 18 Jahren vorgesehen. Die Bestätigung der Volljährigkeit ist verpflichtend, stellt jedoch keine unabhängige Altersprüfung dar."],
    "Potvrđujem da imam najmanje 18 godina. *":["I confirm that I am at least 18 years old. *","Ich bestätige, dass ich mindestens 18 Jahre alt bin. *"],
    "Za prijavu moraš potvrditi da imaš najmanje 18 godina. Učešće maloljetnika trenutno nije omogućeno.":["You must confirm that you are at least 18 to register. Minors cannot currently participate.","Für die Anmeldung musst du bestätigen, dass du mindestens 18 Jahre alt bist. Minderjährige können derzeit nicht teilnehmen."],
    "Pristup podacima ima organizator. Za registraciju, provjeru statusa, statistiku i privatnu pohranu dokaza koristi se Supabase; FormSubmit dostavlja poruke iz kontakt-forme na e-mail organizatora. Stranica dodatno učitava fontove preko Google Fonts, JavaScript biblioteku preko jsDelivr, vremenske podatke preko Open-Meteo i slike s Wikimedia Commons i tztz.ba. Pri učitavanju vanjskih resursa njihovi pružaoci mogu primiti IP adresu, podatke o pregledniku/uređaju i tehničke podatke zahtjeva. Podaci koje uneseš u prijavu, provjeru statusa ili kontakt-formu šalju se odgovarajućem pružaocu samo radi navedene funkcije. Ovi vanjski pružaoci obrađuju podatke prema svojim pravilima privatnosti. Podaci i dokazi učesnika ne objavljuju se javno bez posebnog osnova ili saglasnosti.":["The organiser has access to participant data. Supabase is used for registration, status checks, statistics and private evidence storage; FormSubmit delivers contact-form messages to the organiser’s email. The Supabase project is currently hosted in the eu-west-1 region (Ireland). The site also loads fonts through Google Fonts, a JavaScript library through jsDelivr, weather data through Open-Meteo, and images from Wikimedia Commons and tztz.ba. When external resources load, their providers may receive your IP address, browser/device information and technical request data. Information entered in the registration, status-check or contact form is sent to the relevant provider only to perform that function. These providers process data under their own privacy policies. Participant data and evidence are not published without a separate legal basis or consent.","Der Veranstalter hat Zugriff auf die Teilnehmendendaten. Supabase wird für Anmeldungen, Statusabfragen, Statistiken und die private Speicherung von Nachweisen verwendet; FormSubmit übermittelt Nachrichten aus dem Kontaktformular an die E-Mail-Adresse des Veranstalters. Das Supabase-Projekt wird derzeit in der Region eu-west-1 (Irland) gehostet. Die Website lädt außerdem Schriftarten über Google Fonts, eine JavaScript-Bibliothek über jsDelivr, Wetterdaten über Open-Meteo und Bilder von Wikimedia Commons und tztz.ba. Beim Laden externer Ressourcen können deren Anbieter deine IP-Adresse, Browser-/Geräteinformationen und technische Anfragedaten erhalten. Angaben aus dem Anmelde-, Status- oder Kontaktformular werden nur zur Erbringung der jeweiligen Funktion an den zuständigen Anbieter übermittelt. Diese Anbieter verarbeiten Daten gemäß ihren eigenen Datenschutzrichtlinien. Teilnehmendendaten und Nachweise werden nicht ohne gesonderte Rechtsgrundlage oder Einwilligung veröffentlicht."],

    "Status dokumenta: OBJAVLJENO · INFORMATIVNA VERZIJA 1.0 · 30.11.2026.":["Document status: PUBLISHED · INFORMATIONAL VERSION 1.0 · 30 Nov 2026.","Dokumentenstatus: VERÖFFENTLICHT · INFORMATIONSVERSION 1.0 · 30.11.2026."],
    "Politika privatnosti objavljena je radi transparentnog informisanja učesnika. Obuhvata organizatora, vrste podataka, svrhe obrade, tehničke pružaoce usluga, kontakt za ostvarivanje prava i rokove čuvanja. Fotografija učesnika uz aktivnost je dobrovoljna, nije uslov za učešće i čuva se privatno uz dokaz aktivnosti. Registracija i slanje aktivnosti ostaju isključeni dok organizator ne potvrdi pravni osnov za svaku svrhu, regiju pohrane Supabase projekta i konačnu usklađenost dokumenta s propisima. Objavljivanje ne predstavlja potvrdu pravne valjanosti niti zamjenjuje stručnu pravnu provjeru. Dokazi aktivnosti i dobrovoljne fotografije čuvaju se u privatnom spremištu i nisu javno dostupni.":["This privacy notice is published to inform participants transparently. It identifies the organiser, data categories, processing purposes, technical service providers, contact details for exercising rights and retention periods. A participant photo submitted with an activity is voluntary, is not a condition of participation and is stored privately with the activity evidence. Registration and activity submissions remain disabled until the organiser confirms the legal basis for each purpose, the Supabase project’s storage region and the document’s final compliance with applicable rules. Publication does not certify legal validity or replace professional legal review. Activity evidence and voluntary photos are stored in private storage and are not publicly accessible.","Diese Datenschutzhinweise werden veröffentlicht, um die Teilnehmenden transparent zu informieren. Sie nennen den Veranstalter, die Datenkategorien, Verarbeitungszwecke, technischen Dienstleister, Kontaktangaben zur Ausübung der Rechte und Aufbewahrungsfristen. Ein zusammen mit einer Aktivität eingereichtes Teilnehmerfoto ist freiwillig, keine Teilnahmevoraussetzung und wird zusammen mit dem Aktivitätsnachweis privat gespeichert. Anmeldung und Aktivitätsmeldungen bleiben deaktiviert, bis der Veranstalter die Rechtsgrundlage für jeden Zweck, die Speicherregion des Supabase-Projekts und die endgültige Vereinbarkeit des Dokuments mit den geltenden Vorschriften bestätigt. Die Veröffentlichung bestätigt weder die rechtliche Gültigkeit noch ersetzt sie eine professionelle Rechtsprüfung. Aktivitätsnachweise und freiwillige Fotos werden privat gespeichert und sind nicht öffentlich zugänglich."],

    "Podaci mogu uključivati ime i prezime, e-mail adresu, državu ili mjesto, uzrast odnosno potvrdu punoljetnosti, podatke o aktivnosti i dokaz udaljenosti. Učesnik može dobrovoljno priložiti i svoju fotografiju uz aktivnost; fotografija nije obavezna. Prijave su trenutno ograničene na punoljetne osobe; podaci maloljetnika i roditelja/staratelja se ne prikupljaju.":["Data may include your full name, email address, country or city, age or confirmation that you are an adult, activity details and evidence of distance. You may voluntarily attach a photo to an activity; a photo is not required. Registration is currently limited to adults; data about minors and their parents or guardians is not collected.","Zu den Daten können dein Vor- und Nachname, deine E-Mail-Adresse, dein Land oder Wohnort, dein Alter beziehungsweise die Bestätigung deiner Volljährigkeit, Angaben zur Aktivität und ein Distanznachweis gehören. Du kannst freiwillig ein Foto zu einer Aktivität hinzufügen; ein Foto ist nicht erforderlich. Die Anmeldung ist derzeit auf Erwachsene beschränkt; Daten über Minderjährige und ihre Eltern oder Erziehungsberechtigten werden nicht erhoben."],
    "Takmičenje se završava 15.01.2027. u 23:59 po vremenu u Bosni i Hercegovini. Prijavni podaci čuvaju se 12 mjeseci nakon završetka događaja. Dokazi aktivnosti i dobrovoljne fotografije uz aktivnost čuvaju se 90 dana nakon stvarne objave konačnih rezultata, koja je planirana odmah nakon završetka takmičenja. Podaci iz kontakt-upita čuvaju se 12 mjeseci od posljednje komunikacije. Po isteku navedenih rokova podaci se brišu ili anonimiziraju, osim ako je duže čuvanje nužno zbog zakonske obaveze ili radi uspostavljanja, ostvarivanja ili odbrane pravnih zahtjeva. Zahtjev za brisanje može se uputiti organizatoru, uz uvažavanje primjenjivih zakonskih obaveza i izuzetaka.":["The competition ends on 15 January 2027 at 23:59 Bosnia and Herzegovina time (CET). Registration data is retained for 12 months after the event ends. Activity evidence and voluntary activity photos are retained for 90 days after the final results are actually published; publication is planned immediately after the competition ends. Contact enquiry data is retained for 12 months from the last communication. After these periods, data is deleted or anonymised unless longer retention is necessary to meet a legal obligation or to establish, exercise or defend legal claims. A deletion request may be sent to the organiser, subject to applicable legal obligations and exceptions.","Der Wettbewerb endet am 15.01.2027. um 23:59 Uhr bosnisch-herzegowinischer Zeit (MEZ). Anmeldedaten werden 12 Monate nach Ende der Veranstaltung gespeichert. Aktivitätsnachweise und freiwillig eingereichte Aktivitätsfotos werden 90 Tage nach der tatsächlichen Veröffentlichung der endgültigen Ergebnisse gespeichert; die Veröffentlichung ist unmittelbar nach Ende des Wettbewerbs geplant. Daten aus Kontaktanfragen werden 12 Monate ab der letzten Kommunikation gespeichert. Nach Ablauf dieser Fristen werden die Daten gelöscht oder anonymisiert, sofern eine längere Speicherung nicht zur Erfüllung einer gesetzlichen Pflicht oder zur Geltendmachung, Ausübung oder Verteidigung von Rechtsansprüchen erforderlich ist. Ein Antrag auf Löschung kann unter Berücksichtigung geltender gesetzlicher Pflichten und Ausnahmen an den Veranstalter gerichtet werden."],
    "Pravni osnov mora biti utvrđen zasebno za svaku svrhu obrade i jasno naveden prije aktiviranja registracije. Saglasnost se neće koristiti kao univerzalni osnov za obradu koja je nužna za organizaciju događaja. Saglasnost za javnu objavu fotografija ili ličnih priča tražit će se odvojeno i nije uslov za učešće. Učešće osoba mlađih od 18 godina trenutno nije omogućeno jer sistem još ne provodi nezavisnu provjeru identiteta i saglasnosti roditelja/staratelja. Prijave maloljetnika neće biti prihvaćene samo na osnovu checkbox potvrde.":["The legal basis must be determined separately for each processing purpose and clearly stated before registration is enabled. Consent will not be used as a blanket legal basis for processing necessary to organise the event. Separate consent will be requested for public publication of photos or personal stories, and this is not a condition of participation. Participation by people under 18 is currently unavailable because the system does not independently verify parent or legal guardian identity and consent. Registrations for minors will not be accepted based only on a checkbox.","Die Rechtsgrundlage muss für jeden Verarbeitungszweck gesondert festgelegt und vor Freischaltung der Anmeldung klar angegeben werden. Eine Einwilligung wird nicht pauschal als Rechtsgrundlage für Verarbeitungen verwendet, die zur Organisation der Veranstaltung erforderlich sind. Für die öffentliche Veröffentlichung von Fotos oder persönlichen Geschichten wird eine gesonderte Einwilligung eingeholt; sie ist keine Teilnahmevoraussetzung. Die Teilnahme von Personen unter 18 Jahren ist derzeit nicht möglich, da das System die Identität und Zustimmung der Eltern oder Erziehungsberechtigten nicht unabhängig überprüft. Anmeldungen Minderjähriger werden nicht allein aufgrund eines Kontrollkästchens angenommen."],

    "Prijavni podaci čuvaju se 12 mjeseci nakon završetka događaja. Dokazi aktivnosti čuvaju se 90 dana nakon objave konačnih rezultata. Podaci iz kontakt-upita čuvaju se 12 mjeseci od posljednje komunikacije. Po isteku navedenih rokova podaci se brišu ili anonimiziraju, osim ako je duže čuvanje nužno zbog zakonske obaveze ili radi uspostavljanja, ostvarivanja ili odbrane pravnih zahtjeva. Zahtjev za brisanje može se uputiti organizatoru, uz uvažavanje primjenjivih zakonskih obaveza i izuzetaka.":["Registration data is retained for 12 months after the event ends. Activity evidence is retained for 90 days after the final results are published. Contact enquiry data is retained for 12 months from the last communication. After these periods, data is deleted or anonymised unless longer retention is necessary to meet a legal obligation or to establish, exercise or defend legal claims. A deletion request may be sent to the organiser, subject to applicable legal obligations and exceptions.","Die Anmeldedaten werden 12 Monate nach Ende der Veranstaltung aufbewahrt. Aktivitätsnachweise werden 90 Tage nach Veröffentlichung der endgültigen Ergebnisse aufbewahrt. Daten aus Kontaktanfragen werden 12 Monate ab der letzten Kommunikation gespeichert. Nach Ablauf dieser Fristen werden die Daten gelöscht oder anonymisiert, sofern eine längere Speicherung nicht zur Erfüllung einer gesetzlichen Pflicht oder zur Geltendmachung, Ausübung oder Verteidigung von Rechtsansprüchen erforderlich ist. Ein Löschantrag kann an den Veranstalter gerichtet werden; dabei gelten die anwendbaren gesetzlichen Pflichten und Ausnahmen."],
    "Pravni osnov mora biti utvrđen zasebno za svaku svrhu obrade i jasno naveden prije aktiviranja registracije. Saglasnost se neće koristiti kao univerzalni osnov za obradu koja je nužna za organizaciju događaja.":["The legal basis must be determined separately for each processing purpose and clearly stated before registration is enabled. Consent will not be used as a blanket basis for processing that is necessary to organise the event.","Die Rechtsgrundlage muss für jeden Verarbeitungszweck gesondert festgelegt und vor Freischaltung der Anmeldung klar angegeben werden. Eine Einwilligung wird nicht pauschal als Grundlage für Verarbeitungen verwendet, die zur Organisation der Veranstaltung erforderlich sind."],
    "Status dokumenta: završna provjera prije prikupljanja podataka.":["Document status: final review before data collection.","Dokumentenstatus: abschließende Prüfung vor der Datenerhebung."],
    "Objavljeni su organizator, vrste podataka, svrhe obrade, tehnički pružaoci usluga, kontakt za ostvarivanje prava i predloženi rokovi čuvanja po kategorijama. Registracija i slanje aktivnosti ostaju isključeni dok organizator ne potvrdi pravni osnov za svaku svrhu i regiju pohrane Supabase projekta. Dokazi aktivnosti čuvaju se u privatnom spremištu i nisu javno dostupni. Kontakt za pitanja i zahtjeve:":["The organiser, data categories, processing purposes, technical service providers, contact for exercising rights and proposed category-specific retention periods are identified. Registration and activity submissions remain disabled until the organiser confirms the legal basis for each purpose and the Supabase project storage region. Activity evidence is kept in private storage and is not publicly accessible. Contact for questions and requests:","Der Veranstalter, die Datenkategorien, Verarbeitungszwecke, technischen Dienstleister, die Kontaktstelle zur Ausübung der Rechte und die vorgeschlagenen kategoriespezifischen Aufbewahrungsfristen sind angegeben. Anmeldung und Aktivitätsmeldungen bleiben deaktiviert, bis der Veranstalter die Rechtsgrundlage für jeden Zweck und die Speicherregion des Supabase-Projekts bestätigt. Aktivitätsnachweise werden privat gespeichert und sind nicht öffentlich zugänglich. Kontakt für Fragen und Anträge:"],
    "Ovaj tekst je informativni nacrt i treba ga pravno provjeriti prije otvaranja prijava.":["This text is an informational draft and must undergo legal review before registration opens.","Dieser Text ist ein Informationsentwurf und muss vor Beginn der Anmeldung rechtlich geprüft werden."],

    "↻ Ponovi spust":["↻ Replay the ride","↻ Abfahrt wiederholen"],
    "Pokret nema samo jedan oblik.":["Movement comes in many forms.","Bewegung kennt viele Formen."],
    "Trčanje":["Running","Laufen"],
    "Hodanje":["Walking","Gehen"],
    "Planinarenje":["Hiking","Wandern"],
    "Biciklizam":["Cycling","Radfahren"],
    "Plivanje":["Swimming","Schwimmen"],
    "Ferata":["Via ferrata","Klettersteig"],
    "Ostale aktivnosti":["Other activities","Weitere Aktivitäten"],
    "Izaberi aktivnost koja ti odgovara. Priznajemo različite načine kretanja, uz jedan važan uslov: ostvarena udaljenost mora biti jasno i vjerodostojno dokaziva.":["Choose the activity that suits you. We recognise different ways of moving, with one important condition: the distance achieved must be clearly and credibly verifiable.","Wähle die Aktivität, die zu dir passt. Wir erkennen verschiedene Bewegungsformen an – vorausgesetzt, die zurückgelegte Distanz lässt sich eindeutig und glaubwürdig nachweisen."],
    "Cestovno · trail staze":["Road · trail running","Straße · Trailrunning"],
    "Šetnja · rekreativno":["Walks · recreational","Spaziergänge · Freizeit"],
    "Planinarske staze · usponi":["Hiking trails · ascents","Wanderwege · Aufstiege"],
    "Cestovni · brdski bicikl":["Road · mountain biking","Rennrad · Mountainbike"],
    "Bazen · otvorena voda":["Pool · open water","Schwimmbad · Freiwasser"],
    "Osigurana penjačka ruta":["Protected climbing route","Gesicherte Kletterroute"],
    "Uz dokazivu udaljenost":["With verifiable distance","Mit nachweisbarer Distanz"],
    "Važno je da se udaljenost može provjeriti.":["The distance must be verifiable.","Die Distanz muss überprüfbar sein."],
    "Za svaku aktivnost dostavi dokaz s datumom i pređenom udaljenošću. Za feratu i druge aktivnosti bez standardnog zapisa distance potreban je vjerodostojan GPS trag ili drugi dokaz dužine rute.":["For every activity, submit evidence showing the date and distance covered. For via ferrata and other activities without a standard distance record, provide a credible GPS track or other proof of route length.","Reiche für jede Aktivität einen Nachweis mit Datum und zurückgelegter Distanz ein. Für Klettersteige und andere Aktivitäten ohne standardisierte Distanzaufzeichnung ist ein glaubwürdiger GPS-Track oder ein anderer Nachweis der Streckenlänge erforderlich."],
    "ORGANIZATOR · REKREATIVNI TRKAČ":["ORGANISER · RECREATIONAL RUNNER","ORGANISATOR · HOBBYLÄUFER"],
    "Tuzla, Bosna i Hercegovina · ARK Gračanica":["Tuzla, Bosnia and Herzegovina · ARK Gračanica","Tuzla, Bosnien und Herzegowina · ARK Gračanica"],
    "SPORT · ZAJEDNICA · POKRET":["SPORT · COMMUNITY · MOVEMENT","SPORT · GEMEINSCHAFT · BEWEGUNG"],
    "Rekreativni trkač iz Tuzle i član ARK Gračanica. Kroz cestovne i trail trke gradi vlastito iskustvo, a sport vidi kao priliku za upornost, nova poznanstva i aktivniji život.":["A recreational runner from Tuzla and a member of ARK Gračanica. Road and trail races are part of his journey, while sport offers a way to build perseverance, meet people and live more actively.","Ein Freizeitläufer aus Tuzla und Mitglied von ARK Gračanica. Straßen- und Trailläufe prägen seinen sportlichen Weg; Sport bedeutet für ihn Ausdauer, neue Begegnungen und einen aktiveren Alltag."],
    "Gračanica Trail · Plava staza":["Gračanica Trail · Blue course","Gračanica Trail · Blaue Strecke"],
    "Vrijeme na cilju · 2025.":["Finish time · 2025","Zielzeit · 2025"],
    "Mjesto ukupno · 2025.":["Overall place · 2025","Gesamtplatzierung · 2025"],
    "Polumaraton · Tuzla 2026.":["Half marathon · Tuzla 2026","Halbmarathon · Tuzla 2026"],
    "Plava staza, 22,5 km i približno 850 m uspona. Vrijeme 3:23:17, tempo 9:02 min/km; 13. mjesto u ukupnom poretku i 14. u kategoriji.":["Blue course, 22.5 km and approximately 850 m of elevation gain. Finish time: 3:23:17, pace: 9:02 min/km; 13th overall and 14th in the category.","Blaue Strecke, 22,5 km und etwa 850 Höhenmeter. Zielzeit: 3:23:17, Tempo: 9:02 min/km; 13. Platz gesamt und 14. in der Kategorie."],
    "Na Tuzlanskom maratonu 2026. završio je polumaraton od 21,095 km za 2:14:59. Svaki nastup donio je novo iskustvo — ali i podsjetnik da trčanje nije samo rezultat na satu, nego i podrška, disciplina i ljudi koje upoznajemo na putu.":["At the 2026 Tuzla Marathon, he completed the half marathon distance of 21.095 km in 2:14:59. Every race has brought new experience — and a reminder that running is about more than the clock: it is also about support, discipline and the people we meet along the way.","Beim Tuzla-Marathon 2026 absolvierte er den Halbmarathon über 21,095 km in 2:14:59. Jeder Lauf brachte neue Erfahrungen — und die Erinnerung, dass Laufen mehr ist als die Zeit auf der Uhr: Es geht auch um Unterstützung, Disziplin und die Menschen, denen wir unterwegs begegnen."],
    "ZAŠTO SAM POKRENUO OVAJ IZAZOV":["WHY I STARTED THIS CHALLENGE","WARUM ICH DIESE HERAUSFORDERUNG INS LEBEN GERUFEN HABE"],
    "Trčanje sam zavolio zbog osjećaja slobode i zadovoljstva koje donosi kretanje. Ovom trkom želim posebno mladima poslati jednostavnu poruku: vrijedi dio vremena pred ekranima zamijeniti boravkom na otvorenom, kretanjem i druženjem.":["I fell in love with running because of the freedom and satisfaction that movement brings. Through this race, I want to share a simple message, especially with young people: replace some screen time with fresh air, movement and time together.","Ich habe das Laufen wegen des Gefühls von Freiheit und der Freude an Bewegung schätzen gelernt. Mit diesem Lauf möchte ich besonders jungen Menschen eine einfache Botschaft vermitteln: Ein Teil der Bildschirmzeit lässt sich durch Zeit im Freien, Bewegung und Gemeinschaft ersetzen."],
    "Virtualnu novogodišnju trku pokrećem iz Tuzle kako bih taj poziv učinio dostupnim svima — bez obzira na iskustvo, tempo ili mjesto iz kojeg učestvuju. Dovoljno je odabrati aktivnost, napraviti prvi korak i biti dio zajedničke priče.":["I am launching the Virtual New Year’s Race from Tuzla to make that invitation accessible to everyone, regardless of experience, pace or location. Choose an activity, take the first step and become part of a shared story.","Ich veranstalte den virtuellen Neujahrslauf von Tuzla aus, um möglichst vielen Menschen diese Einladung zu ermöglichen – unabhängig von Erfahrung, Tempo oder Wohnort. Wähle eine Aktivität, mach den ersten Schritt und werde Teil einer gemeinsamen Geschichte."],
    "Iz Tuzle, pokret za cijeli svijet.":["From Tuzla, movement for the whole world.","Aus Tuzla – Bewegung für die ganze Welt."],

    "MALA NOVOGODIŠNJA AVANTURA":["A LITTLE NEW YEAR ADVENTURE","EIN KLEINES NEUJAHRSABENTEUER"],
    "Vidimo se na sljedećem":["See you on the next","Wir sehen uns beim nächsten"],
    "kilometru!":["kilometre!","Kilometer!"],
    "Iz Tuzle, s osmijehom u novu godinu.":["From Tuzla, with a smile into the new year.","Aus Tuzla, mit einem Lächeln ins neue Jahr."],

    "PRODUŽENI ROK · 04.01. - 15.01.2027.":["EXTENDED PERIOD · 04 JAN - 15 JAN 2027","VERLÄNGERTER ZEITRAUM · 04.01. - 15.01.2027"],
    "Još vremena za":["More time for","Mehr Zeit für"],
    "tvoj izazov.":["your challenge.","deine Herausforderung."],
    "Za učesnike koji se prijave od 4. do 15. januara, produženi period aktivnosti traje do 15. januara 2027. godine.":["For participants who register between 4 and 15 January, the extended activity period runs until 15 January 2027.","Für Teilnehmende, die sich zwischen dem 4. und 15. Januar anmelden, läuft der verlängerte Aktivitätszeitraum bis zum 15. Januar 2027."],
    "ŽIVA BAŠTINA · DIGITALNO IZDANJE":["LIVING HERITAGE · DIGITAL EDITION","LEBENDIGES ERBE · DIGITALE AUSGABE"],
    "Otvori priču o Tuzli.":["Open the story of Tuzla.","Öffne die Geschichte von Tuzla."],
    "Prolistaj malu ilustrovanu hroniku grada na zrnu soli — od Salinesa i starih solana do Panonike i Tuzle danas.":["Browse a short illustrated chronicle of the city on a grain of salt — from Salines and the old saltworks to Panonika and Tuzla today.","Blättere durch eine illustrierte Chronik der Stadt auf dem Salzkorn — von Salines und den alten Salinen bis Panonika und zum heutigen Tuzla."],
    "EDICIJA · GRAD NA ZRNU SOLI":["EDITION · THE CITY ON A GRAIN OF SALT","EDITION · DIE STADT AUF EINEM KORN SALZ"],
    "Hronika":["Chronicle","Chronik"],
    "jednog grada":["of a city","einer Stadt"],
    "Tuzla kroz vrijeme":["Tuzla through time","Tuzla im Wandel der Zeit"],
    "Otvori knjigu":["Open the book","Buch öffnen"],
    "Stranice digitalne knjige o historiji Tuzle":["Pages of the digital book about Tuzla's history","Seiten des digitalen Buches zur Geschichte von Tuzla"],
    "Lijeva stranica knjige":["Left-hand book page","Linke Buchseite"],
    "Desna stranica knjige":["Right-hand book page","Rechte Buchseite"],
    "Kontrole digitalne knjige":["Digital book controls","Steuerung des digitalen Buches"],
    "Stranice 1–2 od 16":["Pages 1–2 of 16","Seiten 1–2 von 16"],
    "Prethodna":["Previous","Zurück"],
    "Sljedeća":["Next","Weiter"],
    "Zvuk uključen":["Sound on","Ton an"],
    "Zatvori knjigu":["Close book","Buch schließen"],
    "Koristi strelice ili dugmad ispod knjige za listanje.":["Use the arrow keys or the buttons below the book to turn pages.","Verwende die Pfeiltasten oder die Schaltflächen unter dem Buch zum Umblättern."],
    "Fotografije i historijske napomene imaju navedene izvore. Zvučni efekti listanja i zatvaranja simuliraju šuštanje i dodir papirnih stranica te se mogu isključiti.":["Photos and historical notes include their sources. The page-turning and closing effects simulate the rustle and touch of paper and can be switched off.","Fotos und historische Hinweise sind mit Quellen versehen. Die Umblätter- und Schließgeräusche simulieren das Rascheln und Berühren von Papier und können ausgeschaltet werden."],
    "POČETAK PRIČE":["THE STORY BEGINS","DER ANFANG DER GESCHICHTE"],
    "Ime koje čuva trag":["A name that preserves a trace","Ein Name, der Spuren bewahrt"],
    "Historija Tuzle ne počinje jednom građevinom, već prirodnim bogatstvom koje je privlačilo ljude: slanom vodom i naslagama kamene soli.":["Tuzla's history does not begin with a single building, but with a natural resource that drew people here: salty water and deposits of rock salt.","Die Geschichte Tuzlas beginnt nicht mit einem einzelnen Gebäude, sondern mit einem Naturreichtum, der Menschen anzog: Salzwasser und Steinsalzvorkommen."],
    "Grad se kroz historiju pojavljivao pod različitim imenima: Castron de Salenes, Salenes, Ad Salinas, Soli, Memlehatejn, Memleha-i Zir i Tuz. Ti nazivi, u jezicima svojih vremena, čuvaju trag veze Tuzle sa solju.":["Throughout history, the city has appeared under different names: Castron de Salenes, Salenes, Ad Salinas, Soli, Memlehatejn, Memleha-i Zir and Tuz. In the languages of their time, these names preserve the city’s connection with salt.","Im Laufe der Geschichte trug die Stadt verschiedene Namen: Castron de Salenes, Salenes, Ad Salinas, Soli, Memlehatejn, Memleha-i Zir und Tuz. In den Sprachen ihrer Zeit bewahren diese Namen die Verbindung der Stadt zum Salz."],
    "Ime Tuzla vezuje se za tursku riječ tuz — so. Tako je so postala mnogo više od robe: postala je dio imena, privrede i identiteta grada.":["The name Tuzla is linked to the Turkish word tuz — salt. Salt became much more than a commodity: it became part of the city's name, economy and identity.","Der Name Tuzla wird mit dem türkischen Wort tuz — Salz — verbunden. Salz wurde zu mehr als einer Handelsware: Es wurde Teil des Namens, der Wirtschaft und der Identität der Stadt."],
    "Grad je svoje ime ponio iz onoga što je čuvao ispod zemlje.":["The city took its name from what it held beneath the ground.","Die Stadt erhielt ihren Namen von dem, was unter der Erde lag."],
    "Historijska razglednica starog centra Tuzle":["Historical postcard of Tuzla's old centre","Historische Postkarte des alten Zentrums von Tuzla"],
    "Stari centar Tuzle na historijskoj razglednici":["Tuzla's old centre on a historical postcard","Das alte Zentrum von Tuzla auf einer historischen Postkarte"],
    "Grad Tuzla — Historija Tuzle":["City of Tuzla — History of Tuzla","Stadt Tuzla — Geschichte von Tuzla"],
    "OSMANSKI PERIOD":["THE OTTOMAN PERIOD","DIE OSMANISCHE ZEIT"],
    "Soni trg i stari bunar":["The Salt Square and the old well","Der Salzplatz und der alte Brunnen"],
    "Za vrijeme osmanske uprave proizvodnja soli postala je organizovanija. Na današnjem Sonom trgu 1476. godine iskopan je soni bunar, a Tuzla je naredne godine proglašena carskim hasom.":["Under Ottoman rule, salt production became more organised. A salt well was dug at today’s Salt Square in 1476, and the following year Tuzla was declared an imperial estate.","Unter osmanischer Herrschaft wurde die Salzproduktion stärker organisiert. Am heutigen Salzplatz wurde 1476 ein Salzbrunnen gegraben; im folgenden Jahr wurde Tuzla zur kaiserlichen Domäne erklärt."],
    "Na trgu se slana voda iskuhavala u velikim tavama. Prema historijskom prikazu Grada Tuzle, u jednom periodu bilo ih je i do osamdeset.":["Salt water was boiled in large pans on the square. According to the City of Tuzla's historical account, there were as many as eighty at one time.","Auf dem Platz wurde Salzwasser in großen Pfannen gesiedet. Laut dem historischen Überblick der Stadt Tuzla gab es zeitweise bis zu achtzig davon."],
    "Oko bunara, posla i trgovine razvijalo se naselje. Soni trg ostao je jedan od najvažnijih simbola veze između Tuzle i soli.":["A settlement grew around the well, the work and the trade. Salt Square remains one of the strongest symbols of Tuzla's bond with salt.","Um den Brunnen, die Arbeit und den Handel herum entwickelte sich die Siedlung. Der Salzplatz ist eines der wichtigsten Symbole für die Verbindung Tuzlas mit dem Salz geblieben."],
    "godina modernizacije sonog bunara na današnjem Sonom trgu":["year the salt well at today's Salt Square was modernised","Jahr der Modernisierung des Salzbrunnens am heutigen Salzplatz"],
    "Kolaž historijskih razglednica i pogleda na Tuzlu":["A collage of historical postcards and views of Tuzla","Eine Collage historischer Postkarten und Ansichten von Tuzla"],
    "Arhivski prikazi starog gradskog jezgra":["Archival views of the old city centre","Archivansichten der Altstadt"],
    "Grad Tuzla — Grad na zrnu soli":["City of Tuzla — The City on a Grain of Salt","Stadt Tuzla — Die Stadt auf dem Salzkorn"],
    "INDUSTRIJSKO NASLIJEĐE":["INDUSTRIAL HERITAGE","INDUSTRIELLES ERBE"],
    "Kada je so ušla u fabrike":["When salt entered the factories","Als das Salz in die Fabriken kam"],
    "U 19. stoljeću proizvodnja soli počela se mijenjati. Godine 1885. u Simin Hanu pokrenuta je industrijska proizvodnja, što je otvorilo novo poglavlje privredne historije Tuzle.":["In the 19th century, salt production began to change. Industrial production started in Simin Han in 1885, opening a new chapter in Tuzla's economic history.","Im 19. Jahrhundert wandelte sich die Salzproduktion. 1885 begann in Simin Han die industrielle Herstellung und damit ein neues Kapitel der Wirtschaftsgeschichte Tuzlas."],
    "So je povezala rudarsko znanje, tehnologiju, radnike i željezničke pravce. Fabrike i postrojenja postala su prepoznatljiv dio gradskog i prigradskog pejzaža.":["Salt brought together mining expertise, technology, workers and railway routes. Factories and industrial facilities became a familiar part of the urban and suburban landscape.","Salz verband bergbauliches Wissen, Technik, Arbeiter und Eisenbahnlinien. Fabriken und Anlagen wurden zu einem prägenden Teil des städtischen und vorstädtischen Landschaftsbildes."],
    "Stara solana Kreka danas čuva dio tog industrijskog naslijeđa kroz muzejski prostor i priču o radu koji je oblikovao grad.":["Today, the old Kreka saltworks preserves part of this industrial heritage through its museum space and the story of the work that shaped the city.","Heute bewahrt die alte Saline Kreka einen Teil dieses industriellen Erbes in ihrem Museumsbereich und mit der Geschichte der Arbeit, die die Stadt geprägt hat."],
    "početak industrijske proizvodnje soli u Tuzli":["the beginning of industrial salt production in Tuzla","Beginn der industriellen Salzproduktion in Tuzla"],
    "Zgrada stare solane u Tuzli s visokim industrijskim dimnjakom":["The old Tuzla saltworks building with its tall industrial chimney","Das Gebäude der alten Saline in Tuzla mit seinem hohen Industrieschornstein"],
    "Stara solana — industrijsko naslijeđe Tuzle":["The old saltworks — Tuzla's industrial heritage","Die alte Saline — das industrielle Erbe Tuzlas"],
    "Rudnik soli Tuzla — historijat":["Tuzla Salt Mine — history","Salzbergwerk Tuzla — Geschichte"],
    "MUZEJ SOLI":["SALT MUSEUM","SALZMUSEUM"],
    "Predmeti koji pričaju":["Objects that tell stories","Gegenstände, die Geschichten erzählen"],
    "Muzej soli čuva alate, dokumente i predmete koji pokazuju kako se slana voda pretvarala u so kroz različita razdoblja.":["The Salt Museum preserves tools, documents and objects that show how brine was turned into salt in different periods.","Das Salzmuseum bewahrt Werkzeuge, Dokumente und Gegenstände, die zeigen, wie Sole in verschiedenen Epochen zu Salz verarbeitet wurde."],
    "Postavka povezuje dugu tradiciju proizvodnje — od tragova neolitskog naselja i posuda za iskuhavanje, do industrijskih uređaja i fotografija radničkog života.":["The collection connects a long production tradition — from traces of a Neolithic settlement and boiling vessels to industrial equipment and photographs of working life.","Die Ausstellung verbindet eine lange Produktionstradition — von Spuren einer neolithischen Siedlung und Siedegefäßen bis hin zu Industrieanlagen und Fotografien aus dem Arbeitsleben."],
    "Muzejski predmeti podsjećaju da historija nije samo niz datuma. Ona živi i u rukama ljudi koji su radili, učili i prenosili zanat.":["The museum objects remind us that history is more than a sequence of dates. It also lives in the hands of people who worked, learned and passed on their craft.","Die Museumsobjekte erinnern daran, dass Geschichte mehr ist als eine Folge von Jahreszahlen. Sie lebt auch in den Händen der Menschen, die arbeiteten, lernten und ihr Handwerk weitergaben."],
    "Historijski uređaj za proizvodnju soli izložen u Muzeju soli":["Historical salt-production apparatus on display in the Salt Museum","Historische Anlage zur Salzherstellung im Salzmuseum"],
    "Historijski uređaj iz muzejske zbirke":["Historical equipment from the museum collection","Historische Anlage aus der Museumssammlung"],
    "Turistička zajednica Tuzle — Muzej soli":["Tuzla Tourist Board — Salt Museum","Tourismusverband Tuzla — Salzmuseum"],
    "KULTURNO NASLIJEĐE":["CULTURAL HERITAGE","KULTURELLES ERBE"],
    "Grad više vjera i slojeva":["A city of many faiths and layers","Eine Stadt vieler Glaubensrichtungen und Schichten"],
    "Tuzlanski identitet oblikovali su susreti različitih zajednica, običaja i graditeljskih tradicija. U starom gradskom tkivu nalaze se džamije, crkve, groblja, javne zgrade i tragovi industrijskog razvoja.":["Tuzla's identity has been shaped by encounters among different communities, customs and building traditions. The old urban fabric includes mosques, churches, cemeteries, public buildings and traces of industrial development.","Die Identität Tuzlas wurde durch Begegnungen verschiedener Gemeinschaften, Bräuche und Bautraditionen geprägt. Im historischen Stadtgefüge finden sich Moscheen, Kirchen, Friedhöfe, öffentliche Gebäude und Spuren der industriellen Entwicklung."],
    "Poljska, odnosno Turalibegova džamija, sa grobljem i turbetom, uvrštena je među nacionalne spomenike Bosne i Hercegovine.":["The Poljska, or Turalibegova Mosque, together with its cemetery and türbe, is listed among the national monuments of Bosnia and Herzegovina.","Die Poljska- bzw. Turalibeg-Moschee mit ihrem Friedhof und Türbe gehört zu den Nationaldenkmälern von Bosnien und Herzegowina."],
    "Takva mjesta nisu samo arhitektura. Ona svjedoče o ljudima, komšilucima i svakodnevnom životu koji su se kroz stoljeća slagali u jedan grad.":["Places like these are more than architecture. They bear witness to the people, neighbourhoods and everyday lives that came together to form a city over centuries.","Solche Orte sind mehr als Architektur. Sie erzählen von Menschen, Nachbarschaften und dem Alltag, aus denen über Jahrhunderte eine Stadt entstand."],
    "Turalibegova Poljska džamija u Tuzli u večernjem svjetlu":["Turalibegova (Poljska) Mosque in Tuzla in the evening light","Die Turalibeg-Moschee (Poljska džamija) in Tuzla im Abendlicht"],
    "Turalibegova (Poljska) džamija":["Turalibegova (Poljska) Mosque","Turalibeg-Moschee (Poljska džamija)"],
    "Turistička zajednica Tuzle — spomenici":["Tuzla Tourist Board — monuments","Tourismusverband Tuzla — Denkmäler"],
    "GRAD KOJI SE MIJENJAO":["A CITY IN TRANSFORMATION","EINE STADT IM WANDEL"],
    "So, tlo i cijena razvoja":["Salt, the ground and the cost of development","Salz, Boden und der Preis der Entwicklung"],
    "Ispod Tuzle nalaze se naslage kamene soli. Njihova eksploatacija donijela je radna mjesta i industrijski razvoj, ali je nekontrolisano izluživanje slanice izazvalo i slijeganje tla.":["Rock-salt deposits lie beneath Tuzla. Their exploitation brought jobs and industrial development, but uncontrolled brine extraction also caused ground subsidence.","Unter Tuzla liegen Steinsalzvorkommen. Ihre Nutzung brachte Arbeitsplätze und industrielle Entwicklung, doch die unkontrollierte Solegewinnung führte auch zu Bodensenkungen."],
    "Tokom 20. stoljeća promjene tla postale su ozbiljan urbanistički izazov. Sedamdesetih godina slijeganje je bilo posebno izraženo, a grad je izgubio brojne stambene, privredne i kulturne objekte.":["During the 20th century, ground movement became a serious urban-planning challenge. Subsidence was especially pronounced in the 1970s, and the city lost many residential, economic and cultural buildings.","Im 20. Jahrhundert wurden die Bodenbewegungen zu einer großen städtebaulichen Herausforderung. In den 1970er Jahren war die Bodensenkung besonders ausgeprägt; die Stadt verlor zahlreiche Wohn-, Wirtschafts- und Kulturgebäude."],
    "Ova složena priča podsjeća da prirodni resurs može biti i blagoslov i odgovornost: razvoj mora čuvati prostor u kojem ljudi žive.":["This complex story reminds us that a natural resource can be both a blessing and a responsibility: development must protect the place where people live.","Diese vielschichtige Geschichte erinnert daran, dass ein Naturreichtum zugleich Segen und Verantwortung sein kann: Entwicklung muss den Lebensraum der Menschen schützen."],
    "Arhivski kolaž starih urbanih pejzaža Tuzle":["An archival collage of old urban scenes in Tuzla","Eine Archivcollage alter Stadtansichten von Tuzla"],
    "Arhivski pogledi na grad koji se mijenjao":["Archival views of a changing city","Archivansichten einer Stadt im Wandel"],
    "Turistička zajednica Tuzle — Historija Tuzle":["Tuzla Tourist Board — History of Tuzla","Tourismusverband Tuzla — Geschichte von Tuzla"],
    "NOVA PRIČA SOLI":["A NEW STORY OF SALT","EINE NEUE GESCHICHTE DES SALZES"],
    "Panonika: naslijeđe koje je postalo susret":["Panonika: heritage transformed into a meeting place","Panonika: Erbe wird zum Begegnungsort"],
    "Dio prostora koji je dugo nosio posljedice slijeganja tla dobio je novu namjenu. Prvo Panonsko jezero otvoreno je 18. jula 2003. godine.":["Part of the area that had long borne the effects of ground subsidence was given a new purpose. The first Pannonian Lake opened on 18 July 2003.","Ein Teil des Gebiets, das lange unter den Folgen der Bodensenkung litt, erhielt eine neue Nutzung. Der erste Pannonische See wurde am 18. Juli 2003 eröffnet."],
    "Kompleks je postepeno rastao, a slana voda, plaže, Slani slapovi, arheološki park i geološka postavka povezali su odmor s pričom o prirodi i prošlosti.":["The complex gradually expanded. Salt water, beaches, salt waterfalls, an archaeological park and a geological exhibition connected leisure with a story about nature and the past.","Der Komplex wurde schrittweise erweitert. Salzwasser, Strände, Salzwasserfälle, ein Archäologiepark und eine geologische Ausstellung verbinden Erholung mit der Geschichte von Natur und Vergangenheit."],
    "Panonika je primjer kako grad može pronaći novo značenje u resursu koji ga je istovremeno oblikovao i stavio pred teške izazove.":["Panonika shows how a city can find new meaning in a resource that both shaped it and presented it with difficult challenges.","Panonika zeigt, wie eine Stadt einem Rohstoff, der sie geprägt und zugleich vor schwierige Herausforderungen gestellt hat, eine neue Bedeutung geben kann."],
    "otvoreno prvo Panonsko slano jezero":["the first Pannonian salt lake opened","Eröffnung des ersten Pannonischen Salzsees"],
    "Panonska slana jezera u Tuzli, snimljena iz zraka":["Aerial view of the Pannonian salt lakes in Tuzla","Luftaufnahme der Pannonischen Salzseen in Tuzla"],
    "Panonska jezera — savremeni simbol Tuzle":["The Pannonian Lakes — a modern symbol of Tuzla","Die Pannonischen Seen — ein modernes Wahrzeichen Tuzlas"],
    "Grad Tuzla — Panonska jezera":["City of Tuzla — Pannonian Lakes","Stadt Tuzla — Pannonische Seen"],
    "KULTURA SJEĆANJA":["CULTURE OF REMEMBRANCE","ERINNERUNGSKULTUR"],
    "Kapija — mjesto poštovanja":["Kapija — a place of remembrance","Kapija — ein Ort des Gedenkens"],
    "Tuzlanska Kapija je mjesto okupljanja koje je 25. maja 1995. godine postalo mjesto jednog od najtežih zločina nad civilima tokom rata u Bosni i Hercegovini.":["Tuzla's Kapija was a gathering place that, on 25 May 1995, became the site of one of the gravest crimes against civilians during the war in Bosnia and Herzegovina.","Kapija in Tuzla was a gathering place that became the site of one of the gravest crimes against civilians during the war in Bosnia and Herzegovina on 25 May 1995."],
    "Danas memorijalno obilježje i Memorijalni centar čuvaju imena, dokumente i lične priče. Sjećanje na stradale dio je savremene historije grada i obaveza prema budućim generacijama.":["Today, the memorial and Memorial Centre preserve names, documents and personal stories. Remembering those who suffered is part of the city's recent history and a responsibility to future generations.","Heute bewahren das Denkmal und das Gedenkzentrum Namen, Dokumente und persönliche Geschichten. Das Gedenken an die Opfer gehört zur jüngeren Geschichte der Stadt und ist eine Verantwortung gegenüber künftigen Generationen."],
    "O ovom poglavlju govori se dostojanstveno: kroz činjenice, poštovanje prema žrtvama i čuvanje kulture mira.":["This chapter is approached with dignity: through facts, respect for the victims and a commitment to a culture of peace.","Dieses Kapitel wird würdevoll behandelt: mit Fakten, Respekt vor den Opfern und dem Einsatz für eine Kultur des Friedens."],
    "Memorijalno obilježje Kapija u centru Tuzle":["The Kapija memorial in central Tuzla","Das Denkmal Kapija im Zentrum von Tuzla"],
    "Memorijalno obilježje na Kapiji":["The Kapija memorial","Das Kapija-Denkmal"],
    "Memorijalni centar Kapija":["Kapija Memorial Centre","Gedenkzentrum Kapija"],
    "TUZLA DANAS":["TUZLA TODAY","TUZLA HEUTE"],
    "Grad koji čuva i stvara":["A city that preserves and creates","Eine Stadt, die bewahrt und gestaltet"],
    "Današnja Tuzla nosi mnogo slojeva: industrijsko naslijeđe, kulturne ustanove, parkove, trgove, sportski život i Panonska jezera u samom centru grada.":["Today's Tuzla carries many layers: industrial heritage, cultural institutions, parks, squares, sporting life and the Pannonian Lakes in the heart of the city.","Das heutige Tuzla vereint viele Schichten: industrielles Erbe, Kultureinrichtungen, Parks, Plätze, Sportleben und die Pannonischen Seen mitten im Stadtzentrum."],
    "Njena priča ne staje u jednu razglednicu. Ona se nastavlja u ljudima, školama, umjetnosti, muzici, radu i susretima na ulicama.":["Its story cannot fit on a single postcard. It continues in its people, schools, art, music, work and encounters in the streets.","Die Geschichte passt auf keine einzelne Postkarte. Sie setzt sich in den Menschen, Schulen, der Kunst, Musik, Arbeit und den Begegnungen auf den Straßen fort."],
    "Kada upoznamo prošlost, bolje razumijemo zbog čega je Tuzla grad na zrnu soli — i zašto je njena priča vrijedna čuvanja.":["When we understand the past, we better understand why Tuzla is a city on a grain of salt — and why its story is worth preserving.","Wenn wir die Vergangenheit kennenlernen, verstehen wir besser, warum Tuzla eine Stadt auf dem Salzkorn ist — und warum ihre Geschichte bewahrt werden sollte."],
    "Tuzla se mijenja, ali pamti šta je izgradilo.":["Tuzla changes, but remembers what shaped it.","Tuzla verändert sich, erinnert sich aber daran, was sie geprägt hat."],
    "Panoramski pogled na Tuzlu s gradskim krovovima i okolnim brdima":["Panoramic view of Tuzla, its rooftops and surrounding hills","Panoramablick auf Tuzla mit den Dächern der Stadt und den umliegenden Hügeln"],
    "Panorama današnje Tuzle":["A panorama of today's Tuzla","Panorama des heutigen Tuzla"],
    "Turistička zajednica grada Tuzla — historija i znamenitosti":["Tuzla Tourist Board — history and landmarks","Tourismusverband der Stadt Tuzla — Geschichte und Sehenswürdigkeiten"],
    "KRAJ LISTANJA · POČETAK ISTRAŽIVANJA":["END OF THE BOOK · BEGINNING OF DISCOVERY","ENDE DES BLÄTTERNS · BEGINN DER ENTDECKUNG"],
    "Nastavi upoznavati Tuzlu":["Keep discovering Tuzla","Entdecke Tuzla weiter"],
    "Ova mala digitalna knjiga uvod je u mnogo širu priču. Svaki trg, ulica, zgrada i porodično sjećanje može otvoriti novo poglavlje.":["This small digital book is an introduction to a much larger story. Every square, street, building and family memory can open a new chapter.","Dieses kleine digitale Buch ist eine Einführung in eine viel größere Geschichte. Jeder Platz, jede Straße, jedes Gebäude und jede Familienerinnerung kann ein neues Kapitel eröffnen."],
    "Posjeti Muzej soli, prošetaj starim gradskim jezgrom, zastani na Sonom trgu i upoznaj kulturne ustanove koje čuvaju umjetnost i dokumente ovog kraja.":["Visit the Salt Museum, walk through the old city centre, pause at Salt Square and explore the cultural institutions that preserve the art and records of this region.","Besuche das Salzmuseum, spaziere durch die Altstadt, halte am Salzplatz inne und entdecke die Kultureinrichtungen, die Kunst und Dokumente dieser Region bewahren."],
    "Historija grada najljepše se čuva kada je istražujemo pažljivo, dijelimo provjerene priče i poštujemo ljude koji su je živjeli.":["A city's history is best preserved when we explore it carefully, share verified stories and respect the people who lived it.","Die Geschichte einer Stadt bewahren wir am besten, wenn wir sie sorgfältig erforschen, belegte Geschichten teilen und die Menschen respektieren, die sie erlebt haben."],
    "Stare razglednice koje prikazuju historijske dijelove Tuzle":["Old postcards showing historical parts of Tuzla","Alte Postkarten mit historischen Ansichten von Tuzla"],
    "Razglednice kao mali prozori u prošlost":["Postcards as small windows into the past","Postkarten als kleine Fenster in die Vergangenheit"],
    "Izvori: Grad Tuzla · Turistička zajednica Tuzle · Rudnik soli · Univerzitet u Tuzli":["Sources: City of Tuzla · Tuzla Tourist Board · Tuzla Salt Mine · University of Tuzla","Quellen: Stadt Tuzla · Tourismusverband Tuzla · Salzbergwerk Tuzla · Universität Tuzla"],
    "Izvor fotografije":["Photo source","Fotoquelle"],
    "Izvor teksta":["Text source","Textquelle"],
    "Stranica":["Page","Seite"],
    "Stranice":["Pages","Seiten"],
    "od":["of","von"],
    "Prethodna stranica":["Previous page","Vorherige Seite"],
    "Sljedeća stranica":["Next page","Nächste Seite"],
    "Isključi zvuk listanja":["Turn page sounds off","Blättergeräusche ausschalten"],
    "Uključi zvuk listanja":["Turn page sounds on","Blättergeräusche einschalten"],
    "Prevuci prstom ulijevo ili udesno za listanje stranica.":["Swipe left or right to turn the pages.","Wische nach links oder rechts, um die Seiten umzublättern."],
    "Zvuk isključen":["Sound off","Ton aus"],
    "Arhivske razglednice starog centra Tuzle":["Archival postcards of old Tuzla","Historische Postkarten des alten Tuzla"],
    "Historijska fotografija Sonog trga u Tuzli s početka 20. stoljeća":["Historical photograph of Tuzla's Salt Square from the early 20th century","Historische Aufnahme des Salzplatzes in Tuzla aus dem frühen 20. Jahrhundert"],
    "Soni trg u Tuzli početkom 20. stoljeća":["Salt Square in Tuzla at the beginning of the 20th century","Der Salzplatz in Tuzla zu Beginn des 20. Jahrhunderts"],
    "Arhiva Tuzlanskog kantona / Univerzitet u Tuzli":["Tuzla Canton Archives / University of Tuzla","Archiv des Kantons Tuzla / Universität Tuzla"],
    "Crno-bijela historijska fotografija solane u Kreki s kraja 19. stoljeća":["Black-and-white historical photograph of the Kreka saltworks from the late 19th century","Historische Schwarz-Weiß-Aufnahme der Saline Kreka aus dem späten 19. Jahrhundert"],
    "Solana u Kreki krajem 19. stoljeća":["The Kreka saltworks at the end of the 19th century","Die Saline Kreka Ende des 19. Jahrhunderts"],
    "Radio Srebrenik":["Radio Srebrenik","Radio Srebrenik"],
    "Zračni pogled na Panonska jezera i gradsko jezgro Tuzle":["Aerial view of the Pannonian Lakes and Tuzla city centre","Luftaufnahme der Pannonischen Seen und des Stadtzentrums von Tuzla"],
    "Panonika i gradsko jezgro iz zraka":["Panonika and the city centre from above","Panonika und das Stadtzentrum aus der Luft"],
    "Drive Magazine":["Drive Magazine","Drive Magazine"],
    "Memorijal Kapija u Tuzli, fotografija iz 2018. godine":["The Kapija memorial in Tuzla, photographed in 2018","Die Gedenkstätte Kapija in Tuzla, Aufnahme aus dem Jahr 2018"],
    "Kapija (Gate) u Tuzli — memorijalno obilježje":["Kapija (Gate) in Tuzla — memorial","Kapija (Tor) in Tuzla — Gedenkstätte"],
    "KalyEV / Wikimedia Commons · CC BY-SA 4.0":["KalyEV / Wikimedia Commons · CC BY-SA 4.0","KalyEV / Wikimedia Commons · CC BY-SA 4.0"],
    "DO ZAVRŠETKA PRODUŽENOG PERIODA":["UNTIL THE EXTENDED PERIOD ENDS","BIS ZUM ENDE DES VERLÄNGERTEN ZEITRAUMS"],
    "Odbrojavanje do završetka produženog perioda aktivnosti. Iskoristi preostalo vrijeme da završiš izazov i pripremiš dokaz.":["Countdown to the end of the extended activity period. Use the remaining time to complete your challenge and prepare your evidence.","Countdown bis zum Ende des verlängerten Aktivitätszeitraums. Nutze die verbleibende Zeit, um deine Herausforderung abzuschließen und deinen Nachweis vorzubereiten."],
    "Pripremi dokaz aktivnosti":["Prepare your activity evidence","Bereite deinen Aktivitätsnachweis vor"],
    "PRODUŽENI PERIOD JE ZAVRŠEN":["THE EXTENDED PERIOD HAS ENDED","DER VERLÄNGERTE ZEITRAUM IST BEENDET"],
    "O organizatoru":["About the organiser","Über den Veranstalter"],
    "IDEJA IZ TUZLE":["AN IDEA FROM TUZLA","EINE IDEE AUS TUZLA"],
    "Virtualna novogodišnja trka nastala je kao inicijativa iz Tuzle — s idejom da sport, kretanje i praznični duh povežu ljude bez obzira na to gdje žive.":["The virtual New Year’s race began as an initiative from Tuzla, with the aim of bringing people together through sport, movement and the festive spirit, wherever they live.","Der virtuelle Neujahrslauf entstand als Initiative aus Tuzla mit dem Ziel, Menschen durch Sport, Bewegung und festliche Stimmung unabhängig von ihrem Wohnort zu verbinden."],
    "Organizacija događaja obuhvata pripremu pravila i rokova, prijave učesnika, prijem i provjeru dostavljenih rezultata te dodjelu digitalnih priznanja. Sve važne informacije i eventualne izmjene objavljuju se na ovoj zvaničnoj stranici.":["Event organisation includes preparing the rules and schedule, participant registration, receiving and checking submitted results, and issuing digital awards. All important information and any updates are published on this official website.","Die Organisation umfasst die Vorbereitung der Regeln und Fristen, die Anmeldung der Teilnehmenden, die Entgegennahme und Prüfung der Ergebnisse sowie die Vergabe digitaler Auszeichnungen. Alle wichtigen Informationen und Änderungen werden auf dieser offiziellen Website veröffentlicht."],
    "Informacije i kontakt":["Information and contact","Informationen und Kontakt"],
    "Osvijetljeni praznični snješko u Gradskom parku u Tuzli":["Illuminated festive snowman in Tuzla City Park","Beleuchteter Weihnachtsschneemann im Stadtpark Tuzla"],
    "Praznična svjetlosna dekoracija i natpis Tuzla u Gradskom parku":["Festive light installation and Tuzla sign in the City Park","Festliche Lichtdekoration und Tuzla-Schriftzug im Stadtpark"],
    "Zimski pejzaž Panonskih jezera u Tuzli":["Winter scenery at the Pannonian Lakes in Tuzla","Winterlandschaft an den Pannonischen Seen in Tuzla"],
    "Praznični sjaj Gradskog parka":["Festive glow of the City Park","Festlicher Glanz des Stadtparks"],
    "Praznični svjetleći vozić u Gradskom parku":["Festive illuminated train in the City Park","Festlich beleuchteter Zug im Stadtpark"],
    "Svjetlosna instalacija I love Tuzla":["I love Tuzla light installation","Lichtinstallation I love Tuzla"],
    "Zimska panorama Panonskih jezera":["Winter panorama of the Pannonian Lakes","Winterpanorama der Pannonischen Seen"],
    "Foto: BH Reporter / Mersiha Bajrić-Bešić":["Photo: BH Reporter / Mersiha Bajrić-Bešić","Foto: BH Reporter / Mersiha Bajrić-Bešić"],
    "Izvor: TZ Tuzla":["Source: Tuzla Tourist Board","Quelle: Tourismusverband Tuzla"],
    "O trci":["About","Über das Rennen"],"Učešće":["Participation","Teilnahme"],"Pravila":["Rules","Regeln"],"Rokovi":["Dates","Termine"],"Nagrade":["Awards","Auszeichnungen"],"Prijava":["Register","Anmeldung"],
    "Preskoči na sadržaj":["Skip to content","Zum Inhalt springen"],"TUZLA · ZIMSKA PRIČA":["TUZLA · A WINTER STORY","TUZLA · EINE WINTERGESCHICHTE"],"Zimska čarolija počinje.":["The winter magic begins.","Der Winterzauber beginnt."],"Pripremamo stazu za novi početak.":["Getting everything ready for a fresh start.","Wir bereiten alles für einen neuen Anfang vor."],"Pripremamo zimsku atmosferu":["Preparing the winter atmosphere","Die Winterstimmung wird vorbereitet"],"Preskoči uvod":["Skip intro","Intro überspringen"],
    "PRVO IZDANJE · 2026 / 2027":["FIRST EDITION · 2026 / 2027","ERSTE AUSGABE · 2026 / 2027"],"TUZLA, BOSNA I HERCEGOVINA":["TUZLA, BOSNIA AND HERZEGOVINA","TUZLA, BOSNIEN UND HERZEGOWINA"],"Pokreni se.":["Get moving.","Beweg dich."],"U novu godinu.":["Into the new year.","Ins neue Jahr."],
    "Prva virtualna novogodišnja trka u Tuzli okuplja ljude iz cijelog svijeta. Trči, hodaj, plivaj ili odaberi svoju aktivnost — i ostvari najmanje 4 kilometra.":["The first virtual New Year’s race in Tuzla brings people together from around the world. Run, walk, swim or choose your activity — and complete at least 4 kilometres.","Der erste virtuelle Neujahrslauf in Tuzla bringt Menschen aus aller Welt zusammen. Laufe, gehe, schwimme oder wähle deine Aktivität – und absolviere mindestens 4 Kilometer."],
    "Pridruži se izazovu":["Join the challenge","Mach mit"],"Kako učestvovati":["How to participate","So nimmst du teil"],"Iz Tuzle, pokret za cijeli svijet.":["From Tuzla, movement for the whole world.","Aus Tuzla – Bewegung für die ganze Welt."],"VIRTUALNI SPORTSKI IZAZOV":["VIRTUAL SPORTS CHALLENGE","VIRTUELLE SPORTLICHE HERAUSFORDERUNG"],"ZVANIČNI PERIOD AKTIVNOSTI":["OFFICIAL ACTIVITY PERIOD","OFFIZIELLER AKTIVITÄTSZEITRAUM"],"Minimalna udaljenost":["Minimum distance","Mindestdistanz"],"Kotizacija":["Entry fee","Teilnahmegebühr"],"Besplatno":["Free","Kostenlos"],"Bez granica":["Without borders","Ohne Grenzen"],"Jedan izazov. Tvoj način. Tvoj tempo.":["One challenge. Your way. Your pace.","Eine Herausforderung. Dein Weg. Dein Tempo."],
    "ZIMSKA PANONIKA":["WINTER PANONICA","WINTERLICHE PANONICA"],"Zimska panorama Panonskih jezera u Tuzli":["Winter panorama of the Pannonian Lakes in Tuzla","Winterpanorama der Pannonischen Seen in Tuzla"],
    "4 kilometra":["4 kilometres","4 Kilometer"],"Minimalno za završetak":["Minimum to finish","Mindestdistanz zum Abschluss"],"0 KM":["0 KM","0 KM"],"Učešće bez kotizacije":["Free participation","Kostenlose Teilnahme"],"Cijeli svijet":["The whole world","Die ganze Welt"],"Učestvuj odakle god želiš":["Take part from wherever you are","Nimm teil, wo immer du bist"],"Digitalne nagrade":["Digital awards","Digitale Auszeichnungen"],"Digitalna priznanja za sve koji završe izazov":["Digital awards for everyone who completes the challenge","Digitale Auszeichnungen für alle, die die Herausforderung abschließen"],
    "IZ TUZLE, POKRET ZA CIJELI SVIJET":["FROM TUZLA, MOVEMENT FOR THE WHOLE WORLD","AUS TUZLA – BEWEGUNG FÜR DIE GANZE WELT"],"PRVA VIRTUALNA NOVOGODIŠNJA TRKA":["THE FIRST VIRTUAL NEW YEAR’S RACE","DER ERSTE VIRTUELLE NEUJAHRSLAUF"],"Pokret":["Movement","Bewegung"],"spaja.":["connects.","verbindet."],"Jedna zajednička ideja — da novu godinu dočekamo aktivno, povezani i bez granica.":["One shared idea — to welcome the new year actively, connected and without borders.","Eine gemeinsame Idee – das neue Jahr aktiv, verbunden und grenzenlos zu begrüßen."],"TRČANJE":["RUNNING","LAUFEN"],"HODANJE · PLANINARENJE · PLIVANJE · BICIKLIZAM":["WALKING · HIKING · SWIMMING · CYCLING","GEHEN · WANDERN · SCHWIMMEN · RADFAHREN"],"PRVO":["FIRST","ERSTE"],"IZDANJE":["EDITION","AUSGABE"],"DOBRO DOŠLI":["WELCOME","WILLKOMMEN"],"Iz Tuzle šaljemo poziv":["From Tuzla, we invite the","Von Tuzla aus laden wir die"],"svijetu.":["world.","Welt ein."],"Ovo nije trka koja traži jedno mjesto okupljanja. Ovo je zajednički izazov koji svako završava na svojoj stazi.":["This is not a race that requires everyone to gather in one place. It is a shared challenge that everyone completes on their own course.","Dies ist kein Lauf, bei dem sich alle an einem Ort treffen müssen. Es ist eine gemeinsame Herausforderung, die jeder auf seiner eigenen Strecke absolviert."],"Ideja je jednostavna: povezati ljude kroz kretanje, podstaći zdrave navike i pokazati da zajednički cilj ne poznaje granice. Bilo da trčiš gradskim ulicama, hodaš planinskom stazom ili biraš drugu priznatu aktivnost, dio si iste novogodišnje priče.":["The idea is simple: connect people through movement, encourage healthy habits and show that a shared goal knows no borders. Whether you run city streets, walk a mountain trail or choose another approved activity, you are part of the same New Year story.","Die Idee ist einfach: Menschen durch Bewegung verbinden, gesunde Gewohnheiten fördern und zeigen, dass ein gemeinsames Ziel keine Grenzen kennt. Ob du durch die Stadt läufst, auf einem Bergweg gehst oder eine andere zugelassene Aktivität wählst – du bist Teil derselben Neujahrsgeschichte."],"Na istoj smo stazi, gdje god da smo.":["We are on the same course, wherever we are.","Wir sind auf derselben Strecke, egal wo wir sind."],
    "JEDNOSTAVNO ZA SVE":["SIMPLE FOR EVERYONE","EINFACH FÜR ALLE"],"Kako učestvovati?":["How to participate?","Wie kannst du teilnehmen?"],"Četiri jednostavna koraka dijele te od završetka novogodišnjeg izazova.":["Four simple steps stand between you and completing the New Year challenge.","Vier einfache Schritte trennen dich vom Abschluss der Neujahrsherausforderung."],"Prijavi se":["Register","Melde dich an"],"Popuni online prijavu tokom perioda registracije i sačuvaj potvrdu prijave.":["Complete the online registration during the registration period and keep your confirmation.","Fülle während des Anmeldezeitraums das Online-Formular aus und bewahre deine Bestätigung auf."],"Pokreni se":["Get moving","Komm in Bewegung"],"Odaberi trčanje, hodanje, biciklizam, plivanje ili drugu prihvatljivu aktivnost.":["Choose running, walking, cycling, swimming or another accepted activity.","Wähle Laufen, Gehen, Radfahren, Schwimmen oder eine andere zugelassene Aktivität."],"Skupi 4 kilometra":["Complete 4 kilometres","Sammle 4 Kilometer"],"Minimum možeš ostvariti jednom aktivnošću ili zbirom više aktivnosti u svom roku.":["You can complete the minimum in one activity or by combining several activities within your deadline.","Du kannst die Mindestdistanz mit einer Aktivität oder durch mehrere Aktivitäten innerhalb deiner Frist erreichen."],"Pošalji dokaz":["Submit proof","Reiche deinen Nachweis ein"],"Dostavi vjerodostojan dokaz aktivnosti i ostvari pravo na digitalnu medalju i diplomu.":["Submit credible proof of your activity to qualify for a digital medal and certificate.","Reiche einen glaubwürdigen Aktivitätsnachweis ein und erhalte Anspruch auf eine digitale Medaille und Urkunde."],
    "TVOJ IZBOR":["YOUR CHOICE","DEINE WAHL"],"Pokret nema samo jedan oblik.":["Movement comes in many forms.","Bewegung hat viele Formen."],"Odaberi aktivnost koja ti odgovara. Važno je da se udaljenost može vjerodostojno evidentirati.":["Choose the activity that suits you. The distance must be verifiably recorded.","Wähle eine Aktivität, die zu dir passt. Die Distanz muss nachvollziehbar dokumentiert werden."],"Trčanje":["Running","Laufen"],"Cestovno · staze":["Road · trails","Straße · Trails"],"Hodanje":["Walking","Gehen"],"Šetnja · planinarenje":["Walking · hiking","Spazieren · Wandern"],"Biciklizam":["Cycling","Radfahren"],"Cestovni · brdski biciklizam":["Road · mountain biking","Rennrad · Mountainbike"],"Plivanje":["Swimming","Schwimmen"],"Bazen · otvorena voda":["Pool · open water","Schwimmbad · Freiwasser"],"Planinarenje":["Hiking","Wandern"],"Staze · usponi":["Trails · climbs","Wege · Aufstiege"],"Ostale aktivnosti":["Other activities","Weitere Aktivitäten"],"U skladu s pravilima":["According to the rules","Im Rahmen der Regeln"],"Napomena: priznaju se i druge sportske ili fizičke aktivnosti kod kojih se može prikazati ostvarena udaljenost. Za feratu i slične aktivnosti dostavi vjerodostojan dokaz pređene rute.":["Note: other sports or physical activities are also accepted when the distance can be demonstrated. For via ferrata and similar activities, submit credible proof of the route covered.","Hinweis: Auch andere sportliche oder körperliche Aktivitäten werden anerkannt, sofern die zurückgelegte Distanz nachgewiesen werden kann. Für Klettersteige und ähnliche Aktivitäten ist ein glaubwürdiger Routennachweis einzureichen."],
    "USLOVI UČEŠĆA":["PARTICIPATION REQUIREMENTS","TEILNAHMEBEDINGUNGEN"],"Pravila trke":["Race rules","Wettkampfregeln"],"Pravila važe jednako za sve učesnike. Pročitaj ih prije početka aktivnosti kako bi tvoj rezultat mogao biti potvrđen.":["The rules apply equally to all participants. Read them before starting so your result can be verified.","Die Regeln gelten für alle Teilnehmenden gleichermaßen. Lies sie vor Beginn der Aktivität, damit dein Ergebnis bestätigt werden kann."],"Uslovi i distanca":["Requirements and distance","Bedingungen und Distanz"],"Ko može učestvovati, koje aktivnosti se priznaju i kada se ostvaruje minimum.":["Who can participate, which activities count and when the minimum must be completed.","Wer teilnehmen kann, welche Aktivitäten anerkannt werden und bis wann die Mindestdistanz erreicht werden muss."],"Minimalna udaljenost – 4 km":["Minimum distance – 4 km","Mindestdistanz – 4 km"],"Za završetak izazova potrebno je ostvariti najmanje 4 kilometra. Udaljenost možeš ostvariti jednom aktivnošću ili sabiranjem više aktivnosti u roku koji važi za tvoju prijavu.":["To complete the challenge, you must cover at least 4 kilometres. You may do this in one activity or by adding several activities within the deadline that applies to your registration.","Für den Abschluss der Herausforderung musst du mindestens 4 Kilometer zurücklegen. Dies ist in einer Aktivität oder durch die Addition mehrerer Aktivitäten innerhalb deiner Anmeldefrist möglich."],"Priznate aktivnosti":["Accepted activities","Anerkannte Aktivitäten"],"Prihvataju se trčanje, trčanje po stazama, hodanje, planinarenje, ferata, biciklizam, plivanje i druge sportske ili fizičke aktivnosti kod kojih se može vjerodostojno utvrditi pređena udaljenost.":["Running, trail running, walking, hiking, via ferrata, cycling, swimming and other sports or physical activities are accepted when the distance can be credibly verified.","Anerkannt werden Laufen, Trailrunning, Gehen, Wandern, Klettersteig, Radfahren, Schwimmen und andere sportliche oder körperliche Aktivitäten, deren Distanz glaubwürdig nachgewiesen werden kann."],"Period za ostvarenje distance":["Activity period","Zeitraum für die Distanz"],"Aktivnosti se priznaju u periodima navedenim u sekciji Rokovi. Učesnici prijavljeni najkasnije 03.01.2027. završavaju do 03.01.2027, a učesnici koji se prijave od 04.01. do 15.01.2027. završavaju do 15.01.2027.":["Activities count during the periods listed in the Dates section. Participants registered by 3 January 2027 must finish by 3 January; those registering from 4 to 15 January may finish by 15 January 2027.","Aktivitäten werden innerhalb der im Abschnitt Termine genannten Zeiträume anerkannt. Bis zum 03.01.2027 angemeldete Teilnehmende müssen bis zum 03.01. abschließen; Anmeldungen vom 04. bis 15.01. können bis zum 15.01.2027 abschließen."],"Evidencija i fer učešće":["Recording and fair participation","Nachweise und Fairness"],"Kako se potvrđuju aktivnosti i šta se smatra ispravnim rezultatom.":["How activities are verified and what counts as a valid result.","Wie Aktivitäten bestätigt werden und was als gültiges Ergebnis gilt."],"Dokaz o aktivnosti":["Proof of activity","Aktivitätsnachweis"],"Za svaku prijavljenu aktivnost dostavi čitljiv dokaz na kojem se mogu provjeriti datum i udaljenost. Prihvataju se zapisi iz sportskih aplikacija ili uređaja, GPS trag, snimak ekrana uređaja ili drugi vjerodostojan dokaz.":["For each activity, submit readable proof showing the date and distance. Records from sports apps or devices, GPS tracks, screenshots or other credible evidence are accepted.","Reiche für jede Aktivität einen lesbaren Nachweis ein, auf dem Datum und Distanz erkennbar sind. Aufzeichnungen aus Sport-Apps oder Geräten, GPS-Tracks, Screenshots oder andere glaubwürdige Nachweise werden akzeptiert."],"Sabiranje više aktivnosti":["Combining activities","Mehrere Aktivitäten zusammenzählen"],"Ako minimum ostvaruješ kroz više treninga, dostavi dokaz za svaku aktivnost koju uračunavaš. Ista aktivnost ili ista udaljenost ne može se prijaviti više puta.":["If you reach the minimum through several sessions, submit proof for each activity. The same activity or distance may not be submitted more than once.","Wenn du die Mindestdistanz durch mehrere Einheiten erreichst, reiche für jede Aktivität einen Nachweis ein. Dieselbe Aktivität oder Distanz darf nicht mehrfach eingereicht werden."],"Samostalno i pošteno učešće":["Honest participation","Eigenständige und faire Teilnahme"],"Učesnik mora lično ostvariti svaku prijavljenu aktivnost. Nije dozvoljeno lažiranje, mijenjanje ili umnožavanje rezultata, niti uračunavanje udaljenosti pređene motornim vozilom.":["Each participant must personally complete every submitted activity. Falsifying, altering or duplicating results, or counting distance travelled by motor vehicle, is not allowed.","Jede teilnehmende Person muss jede eingereichte Aktivität selbst absolvieren. Das Fälschen, Verändern oder Vervielfältigen von Ergebnissen sowie das Anrechnen von Strecken mit motorisierten Fahrzeugen ist nicht erlaubt."],"Nema propisanog tempa":["No prescribed pace","Kein vorgeschriebenes Tempo"],"Ne postoji minimalna brzina niti vremensko ograničenje za pojedinačnu aktivnost. Hodanje je dozvoljeno, a cilj je sigurno ostvariti ukupno najmanje 4 km u svom roku.":["There is no minimum speed or time limit for an individual activity. Walking is allowed; the goal is to safely complete at least 4 km within your deadline.","Für einzelne Aktivitäten gibt es weder eine Mindestgeschwindigkeit noch ein Zeitlimit. Gehen ist erlaubt; das Ziel ist, innerhalb deiner Frist sicher mindestens 4 km zu erreichen."],"Sigurnost i završetak":["Safety and completion","Sicherheit und Abschluss"],"Odgovorno ponašanje, slanje rezultata i dodjela digitalnih priznanja.":["Responsible conduct, result submission and digital awards.","Verantwortungsvolles Verhalten, Ergebniseinreichung und digitale Auszeichnungen."],"Sigurnost i odgovorno ponašanje":["Safety and responsibility","Sicherheit und verantwortungsvolles Verhalten"],"Biraj rutu i intenzitet u skladu sa svojim mogućnostima. Poštuj saobraćajne propise i lokalna pravila, pazi na druge učesnike u prostoru, nosi odjeću u kojoj si vidljiv kada je potrebno i prilagodi aktivnost vremenskim uslovima.":["Choose a route and intensity that match your abilities. Follow traffic laws and local rules, look out for others, wear visible clothing when needed and adapt your activity to the weather.","Wähle eine Route und Intensität, die deinen Fähigkeiten entsprechen. Beachte Verkehrs- und lokale Regeln, achte auf andere, trage bei Bedarf gut sichtbare Kleidung und passe die Aktivität dem Wetter an."],"Slanje rezultata i priznanja":["Submitting results and awards","Ergebniseinreichung und Auszeichnungen"],"Dokaze pošalji najkasnije do roka koji važi za tvoju prijavu. Nakon provjere ispunjenih uslova, učesnik dobija pravo na digitalnu medalju i diplomu. Fizičke nagrade se ne dodjeljuju.":["Submit your proof by the deadline that applies to your registration. Once the requirements are verified, you qualify for a digital medal and certificate. No physical awards are provided.","Reiche deine Nachweise spätestens bis zu deiner Anmeldefrist ein. Nach Prüfung der Bedingungen erhältst du eine digitale Medaille und Urkunde. Es werden keine physischen Preise vergeben."],"Besplatno i virtualno učešće":["Free virtual participation","Kostenlose virtuelle Teilnahme"],"Učešće je potpuno besplatno i možeš učestvovati iz bilo koje države. Nema zajedničkog fizičkog starta — aktivnost obavljaš na lokaciji koju sam odabereš.":["Participation is completely free and open worldwide. There is no shared physical start — complete your activity wherever you choose.","Die Teilnahme ist vollständig kostenlos und weltweit möglich. Es gibt keinen gemeinsamen Start vor Ort – absolviere deine Aktivität an einem Ort deiner Wahl."],"Važno:":["Important:","Wichtig:"],"Organizator može zatražiti dodatno pojašnjenje ili dokaz ako dostavljena evidencija nije čitljiva ili se iz nje ne mogu potvrditi datum i udaljenost.":["The organiser may request clarification or additional proof if the submitted record is unreadable or does not confirm the date and distance.","Der Veranstalter kann zusätzliche Erläuterungen oder Nachweise anfordern, wenn die eingereichten Aufzeichnungen unleserlich sind oder Datum und Distanz nicht bestätigen."],
    "ZABILJEŽI DATUME":["SAVE THE DATES","TERMINE NOTIEREN"],"Tri datuma.":["Three dates.","Drei Termine."],"Jedan izazov.":["One challenge.","Eine Herausforderung."],"Prijave su otvorene od 1. decembra 2026. do 15. januara 2027. Rok za završetak zavisi od datuma prijave.":["Registration is open from 1 December 2026 to 15 January 2027. Your completion deadline depends on your registration date.","Die Anmeldung ist vom 1. Dezember 2026 bis zum 15. Januar 2027 geöffnet. Deine Abschlussfrist hängt vom Anmeldedatum ab."],"OTVARANJE PRIJAVA":["REGISTRATION PERIOD","ANMELDEZEITRAUM"],"Prijave su otvorene tokom cijelog navedenog perioda. Učešće je besplatno.":["Registration is open throughout this period. Participation is free.","Die Anmeldung ist während des gesamten Zeitraums möglich. Die Teilnahme ist kostenlos."],"ROK ZA UČESNIKE PRIJAVLJENE DO 03.01.":["DEADLINE FOR REGISTRATIONS BY 3 JAN","FRIST FÜR ANMELDUNGEN BIS 03.01."],"Učesnici koji se prijave najkasnije do 03.01.2027. završavaju najmanje 4 km do ovog datuma.":["Participants who register by 3 January 2027 must complete at least 4 km by this date.","Teilnehmende, die sich bis zum 03.01.2027 anmelden, müssen mindestens 4 km bis zu diesem Datum absolvieren."],"KASNIJE PRIJAVE I ZAVRŠETAK":["LATE REGISTRATION AND COMPLETION","SPÄTE ANMELDUNG UND ABSCHLUSS"],"Učesnici koji se prijave od 04.01. do 15.01.2027. mogu ostvariti i dostaviti najmanje 4 km do 15.01.2027.":["Participants registering from 4 to 15 January 2027 may complete and submit at least 4 km by 15 January 2027.","Teilnehmende, die sich vom 04. bis 15.01.2027 anmelden, können mindestens 4 km bis zum 15.01.2027 absolvieren und einreichen."],
    "PRIZNANJA ZA FINIŠERE":["AWARDS FOR FINISHERS","AUSZEICHNUNGEN FÜR FINISHER"],"Medalja i diploma za uspješno završen izazov.":["A medal and certificate for completing the challenge.","Medaille und Urkunde für den erfolgreichen Abschluss."],"Svaki učesnik koji ispuni pravila i dostavi potvrdu o najmanje 4 km dobija digitalnu medalju i personalizovanu diplomu.":["Every participant who meets the rules and submits proof of at least 4 km receives a digital medal and personalised certificate.","Alle Teilnehmenden, die die Regeln erfüllen und mindestens 4 km nachweisen, erhalten eine digitale Medaille und eine personalisierte Urkunde."],"Otvori prikaz ↗":["Open preview ↗","Ansicht öffnen ↗"],"PRIZNANJE ZA FINIŠERA":["FINISHER AWARD","FINISHER-AUSZEICHNUNG"],"Digitalna medalja":["Digital medal","Digitale Medaille"],"Digitalna uspomena na završeni izazov. Dodjeljuje se nakon provjere dostavljenih aktivnosti.":["A digital keepsake for completing the challenge. Awarded after submitted activities are verified.","Eine digitale Erinnerung an die abgeschlossene Herausforderung. Sie wird nach Prüfung der eingereichten Aktivitäten verliehen."],"PERSONALIZOVANO PRIZNANJE":["PERSONALISED AWARD","PERSONALISIERTE AUSZEICHNUNG"],"Digitalna diploma":["Digital certificate","Digitale Urkunde"],"Diploma s imenom učesnika kao potvrda uspješno završenog novogodišnjeg izazova.":["A certificate bearing the participant’s name as confirmation of completing the New Year challenge.","Eine Urkunde mit dem Namen der teilnehmenden Person als Bestätigung des erfolgreich abgeschlossenen Neujahrs-Challenges."],"Priznanja se dostavljaju u digitalnom obliku. Fizička medalja i štampana diploma nisu uključene.":["Awards are delivered digitally. A physical medal and printed certificate are not included.","Die Auszeichnungen werden digital bereitgestellt. Eine physische Medaille und eine gedruckte Urkunde sind nicht enthalten."],
    "TVOJ NOVI POČETAK":["YOUR FRESH START","DEIN NEUANFANG"],"Jesi li spreman/spremna":["Are you ready","Bist du bereit"],"da se pokreneš?":["to get moving?","dich in Bewegung zu setzen?"],"Prijave se otvaraju 1. decembra 2026. godine. Pripremi se, odaberi svoju aktivnost i pridruži se učesnicima iz cijelog svijeta.":["Registration opens on 1 December 2026. Get ready, choose your activity and join participants from around the world.","Die Anmeldung beginnt am 1. Dezember 2026. Bereite dich vor, wähle deine Aktivität und schließe dich Teilnehmenden aus aller Welt an."],"Prijava od 01.12.2026.":["Register from 01.12.2026","Anmeldung ab 01.12.2026"],"Pročitaj pravila":["Read the rules","Regeln lesen"],"Učešće je potpuno besplatno · Minimalna udaljenost 4 km":["Participation is completely free · Minimum distance 4 km","Die Teilnahme ist kostenlos · Mindestdistanz 4 km"],
    "OSTANIMO POVEZANI":["LET’S STAY CONNECTED","BLEIBEN WIR IN KONTAKT"],"Vidimo se na stazi.":["See you on the course.","Wir sehen uns auf der Strecke."],"Prijavni obrazac bit će dostupan od 01.12.2026. Obrazac za slanje rezultata bit će objavljen prije početka aktivnosti. Zvanični linkovi i kontakt organizatora bit će postavljeni ovdje čim budu potvrđeni.":["The registration form will be available from 1 December 2026. The results submission form will be published before activities begin. Official links and organiser contact details will be added here once confirmed.","Das Anmeldeformular ist ab dem 01.12.2026 verfügbar. Das Formular zur Ergebniseinreichung wird vor Beginn der Aktivitäten veröffentlicht. Offizielle Links und Kontaktdaten des Veranstalters werden hier ergänzt, sobald sie bestätigt sind."],"PRIJAVE":["REGISTRATION","ANMELDUNG"],"Obrazac uskoro":["Form coming soon","Formular folgt"],"SLANJE REZULTATA":["RESULT SUBMISSION","ERGEBNISEINREICHUNG"],"Obrazac će biti objavljen":["Form will be published","Formular wird veröffentlicht"],"ORGANIZACIJA":["ORGANISATION","VERANSTALTER"],"Tuzla, Bosna i Hercegovina":["Tuzla, Bosnia and Herzegovina","Tuzla, Bosnien und Herzegowina"],"Jedan izazov. Mnogo načina da se pokreneš. Iz Tuzle, otvoreno za cijeli svijet.":["One challenge. Many ways to get moving. From Tuzla, open to the whole world.","Eine Herausforderung. Viele Wege, aktiv zu werden. Aus Tuzla, offen für die ganze Welt."],"Otvoreno za učesnike iz cijelog svijeta":["Open to participants from around the world","Offen für Teilnehmende aus aller Welt"],"Tvoj način. Tvoj tempo. Bez granica.":["Your way. Your pace. No limits.","Dein Weg. Dein Tempo. Ohne Grenzen."],"ISTRAŽI":["EXPLORE","ENTDECKEN"],"Važni datumi":["Important dates","Wichtige Termine"],"UČESTVUJ":["TAKE PART","MITMACHEN"],"INFORMACIJE":["INFORMATION","INFORMATIONEN"],"Kontakt":["Contact","Kontakt"],"POKRENI SE.":["GET MOVING.","BEWEG DICH."],"GDJE GOD DA SI.":["WHEREVER YOU ARE.","WO IMMER DU BIST."],
    "Prva virtualna novogodišnja trka u Tuzli | 2026/2027":["First Virtual New Year’s Race in Tuzla | 2026/2027","Erster virtueller Neujahrslauf in Tuzla | 2026/2027"],
    "VIRTUALNA TRKA":["VIRTUAL RACE","VIRTUELLER LAUF"],"Tema":["Theme","Design"],"Odaberi jezik":["Choose language","Sprache wählen"],
    "Fotografija: KalyEV":["Photo: KalyEV","Foto: KalyEV"],"Fotografija: El Barto":["Photo: El Barto","Foto: El Barto"],
    "© 2026/2027 Prva virtualna novogodišnja trka u Tuzli":["© 2026/2027 First Virtual New Year’s Race in Tuzla","© 2026/2027 Erster virtueller Neujahrslauf in Tuzla"],
"Aktivnosti":["Activities","Aktivitäten"],
    "Privatnost":["Privacy","Datenschutz"],
    "Politika privatnosti":["Privacy policy","Datenschutzerklärung"],
    "Maid Čorbić · Organizator":["Maid Čorbić · Organiser","Maid Čorbić · Veranstalter"],
    "Rekreativni trkač iz Tuzle i član ARK Gračanica, koji kroz cestovne i trail trke gradi svoju sportsku priču i promoviše upornost, zajedništvo i aktivan način života.":["A recreational runner from Tuzla and member of ARK Gračanica, building his sporting journey through road and trail races while promoting perseverance, community and an active lifestyle.","Ein Freizeitläufer aus Tuzla und Mitglied von ARK Gračanica, der seine sportliche Laufbahn bei Straßen- und Trailläufen gestaltet und Ausdauer, Gemeinschaft und einen aktiven Lebensstil fördert."],
    "Među njegovim značajnijim nastupima su Gračanica Trail na 22,5 km, završen za 3:23:17 uz 13. mjesto u ukupnom poretku, maratonski izazov u Tuzli 2025. i polumaratonski nastup na Tuzlanskom maratonu 2026. s rezultatom 2:14:59. Njegov pristup trčanju ne svodi se samo na vrijeme i plasman, već i na podršku drugim trkačima i povezivanje ljudi kroz sport.":["Notable appearances include the 22.5 km Gračanica Trail, completed in 3:23:17 for 13th overall, a marathon-distance challenge in Tuzla in 2025, and the 2026 Tuzla Marathon half marathon in 2:14:59. His approach to running is about more than times and rankings; it also values supporting other runners and connecting people through sport.","Zu seinen bemerkenswerten Teilnahmen gehören der 22,5-km-Lauf Gračanica Trail, den er in 3:23:17 Stunden auf dem 13. Gesamtrang beendete, eine Marathon-Distanz-Herausforderung in Tuzla 2025 und der Halbmarathon beim Tuzla-Marathon 2026 in 2:14:59. Beim Laufen geht es ihm nicht nur um Zeiten und Platzierungen, sondern auch um gegenseitige Unterstützung und darum, Menschen durch Sport zu verbinden."],
    "Virtualnu novogodišnju trku pokreće iz Tuzle s ciljem da kretanje učini dostupnim što većem broju ljudi — bez obzira na iskustvo, tempo ili mjesto iz kojeg učestvuju.":["He is launching the Virtual New Year’s Race from Tuzla to make movement accessible to as many people as possible, regardless of experience, pace or location.","Er veranstaltet den virtuellen Neujahrslauf von Tuzla aus, um möglichst vielen Menschen Bewegung zu ermöglichen – unabhängig von Erfahrung, Tempo oder Wohnort."],
    "Pročitaj Maidovu trkačku priču":["Read Maid’s running story","Lies Maids Laufgeschichte"],
    "Informacije o događaju":["Event information","Informationen zur Veranstaltung"],
    "Jasni rokovi.":["Clear deadlines.","Klare Fristen."],
    "Bez nedoumica.":["No confusion.","Ohne Unklarheiten."],
    "Prijava i završetak izazova imaju odvojene rokove. Datum tvoje prijave određuje do kada moraš ostvariti i poslati najmanje 4 km.":["Registration and challenge completion have separate deadlines. Your registration date determines when you must complete and submit at least 4 km.","Anmeldung und Abschluss der Herausforderung haben unterschiedliche Fristen. Dein Anmeldedatum bestimmt, bis wann du mindestens 4 km absolvieren und einreichen musst."],
    "Ukupna minimalna udaljenost za svakog učesnika":["Minimum total distance for every participant","Mindestgesamtdistanz für alle Teilnehmenden"],
    "PRIJAVE ZA SVE UČESNIKE":["REGISTRATION FOR ALL PARTICIPANTS","ANMELDUNG FÜR ALLE TEILNEHMENDEN"],
    "Prijava je besplatna. Možeš se prijaviti bilo kojeg dana u ovom periodu, ali obrati pažnju na rok koji važi za tvoj datum prijave.":["Registration is free. You may register on any day in this period, but make sure you follow the deadline that applies to your registration date.","Die Anmeldung ist kostenlos. Du kannst dich an jedem Tag dieses Zeitraums anmelden. Beachte jedoch die Frist, die für dein Anmeldedatum gilt."],
    "GLAVNI PERIOD AKTIVNOSTI":["MAIN ACTIVITY PERIOD","HAUPTZEITRAUM FÜR AKTIVITÄTEN"],
    "Za sve koji se prijave od 01.12.2026. do zaključno 03.01.2027.":["For everyone registering from 1 December 2026 through 3 January 2027.","Für alle, die sich vom 01.12.2026. bis einschließlich 03.01.2027. anmelden."],
    "Najmanje 4 km moraš ostvariti u ovom periodu i dokaz poslati najkasnije 03.01.2027. Udaljenost možeš skupiti jednom aktivnošću ili sabiranjem više aktivnosti.":["You must complete at least 4 km during this period and submit proof no later than 3 January 2027. You may complete the distance in one activity or by combining several activities.","Du musst in diesem Zeitraum mindestens 4 km absolvieren und den Nachweis spätestens am 03.01.2027. einreichen. Die Distanz kann in einer Aktivität oder durch mehrere Aktivitäten erreicht werden."],
    "PRODUŽENI PERIOD ZA KASNIJE PRIJAVE":["EXTENDED PERIOD FOR LATE REGISTRATIONS","VERLÄNGERTER ZEITRAUM FÜR SPÄTE ANMELDUNGEN"],
    "Za sve koji se prijave od 04.01.2027. do zaključno 15.01.2027.":["For everyone registering from 4 January 2027 through 15 January 2027.","Für alle, die sich vom 04.01.2027. bis einschließlich 15.01.2027. anmelden."],
    "Najmanje 4 km ostvari i pošalji dokaz najkasnije 15.01.2027. U obzir ulaze aktivnosti ostvarene u ovom produženom periodu.":["Complete at least 4 km and submit proof no later than 15 January 2027. Only activities completed during this extended period count.","Absolviere mindestens 4 km und reiche den Nachweis spätestens am 15.01.2027. ein. Es zählen Aktivitäten, die innerhalb dieses verlängerten Zeitraums absolviert wurden."],
    "Zapamti:":["Remember:","Merke:"],
    "Ako se prijaviš do 03. januara, tvoj rok je 03. januar. Ako se prijaviš od 04. do 15. januara, tvoj rok je 15. januar. Kasnija prijava ne produžava rok učesnicima iz glavnog perioda.":["If you register by 3 January, your deadline is 3 January. If you register from 4 to 15 January, your deadline is 15 January. A later registration does not extend the deadline for participants in the main period.","Wenn du dich bis zum 3. Januar anmeldest, ist deine Frist der 3. Januar. Bei einer Anmeldung vom 4. bis 15. Januar gilt der 15. Januar als Frist. Eine spätere Anmeldung verlängert nicht die Frist für Teilnehmende des Hauptzeitraums."],
    "Sigurnost, završetak i maloljetnici":["Safety, completion and minors","Sicherheit, Abschluss und Minderjährige"],
    "Sigurno učešće, slanje rezultata, digitalna priznanja i saglasnost roditelja/staratelja.":["Safe participation, result submission, digital awards and parental/guardian consent.","Sichere Teilnahme, Ergebniseinreichung, digitale Auszeichnungen und Zustimmung der Eltern/Erziehungsberechtigten."],
    "Učešće maloljetnih osoba":["Participation by minors","Teilnahme Minderjähriger"],
    "Učešće osoba mlađih od 18 godina trenutno nije omogućeno. Prijave maloljetnika odbija i serverski sistem dok organizator ne uvede zaseban postupak nezavisne provjere saglasnosti roditelja ili zakonskog staratelja.":["Participation by people under 18 is currently unavailable. The server also rejects registrations for minors until the organiser introduces a separate process to independently verify parent or legal guardian consent.","Die Teilnahme von Personen unter 18 Jahren ist derzeit nicht möglich. Der Server lehnt Anmeldungen Minderjähriger ebenfalls ab, bis der Veranstalter ein separates Verfahren zur unabhängigen Überprüfung der Zustimmung eines Elternteils oder gesetzlichen Vormunds einführt."],
    "ZAŠTITA PODATAKA":["DATA PROTECTION","DATENSCHUTZ"],
    "Transparentno objašnjenje podataka koji su potrebni za organizaciju virtualne trke.":["A clear explanation of the information needed to organise the virtual race.","Eine klare Erklärung der Daten, die für die Organisation des virtuellen Laufs benötigt werden."],
    "Ko je odgovoran za podatke?":["Who is responsible for the data?","Wer ist für die Daten verantwortlich?"],
    "Organizator događaja je Maid Čorbić. Za potrebe ove trke obrađuju se samo podaci koji su potrebni za prijavu, komunikaciju s učesnicima, provjeru rezultata i dodjelu digitalnih priznanja.":["The event organiser is Maid Čorbić. Only information necessary for registration, participant communication, result verification and issuing digital awards is processed for this race.","Veranstalter ist Maid Čorbić. Für diesen Lauf werden nur Daten verarbeitet, die für Anmeldung, Kommunikation mit Teilnehmenden, Ergebnisprüfung und digitale Auszeichnungen erforderlich sind."],
    "Koji podaci se mogu prikupljati?":["What information may be collected?","Welche Daten können erhoben werden?"],
    "Podaci mogu uključivati ime i prezime, e-mail adresu, državu ili mjesto, uzrast odnosno potvrdu punoljetnosti, podatke o aktivnosti i dokaz udaljenosti. Za maloljetne učesnike obrađuju se i nužni podaci roditelja/staratelja radi potvrde saglasnosti.":["Information may include name, email address, country or location, age or confirmation of legal adulthood, activity details and proof of distance. For minors, the necessary information about a parent/guardian is also processed to confirm consent.","Die Daten können Vor- und Nachname, E-Mail-Adresse, Land oder Ort, Alter bzw. Bestätigung der Volljährigkeit, Aktivitätsdaten und Distanznachweise umfassen. Bei Minderjährigen werden auch die notwendigen Angaben zum Elternteil/Vormund verarbeitet, um die Zustimmung zu bestätigen."],
    "Zašto se podaci koriste?":["Why is the information used?","Wofür werden die Daten verwendet?"],
    "Podaci se koriste isključivo za administraciju događaja: obradu prijave, slanje važnih obavještenja, provjeru ispunjenja uslova, rješavanje eventualnih pitanja i izradu personalizovane digitalne diplome. Ne prodaju se niti koriste za slanje nepovezanih marketinških poruka.":["Information is used only to administer the event: process registrations, send important notices, verify eligibility, handle questions and prepare personalised digital certificates. It is not sold or used for unrelated marketing messages.","Die Daten werden ausschließlich zur Verwaltung der Veranstaltung verwendet: Anmeldung, wichtige Mitteilungen, Prüfung der Teilnahmebedingungen, Bearbeitung von Fragen und Erstellung personalisierter digitaler Urkunden. Sie werden weder verkauft noch für sachfremde Werbung verwendet."],
    "Ko može pristupiti podacima?":["Who can access the information?","Wer kann auf die Daten zugreifen?"],
    "Pristup ima organizator i, kada je tehnički neophodno, pružaoci usluga koje organizator koristi za obrasce, e-mail ili pohranu podataka. Podaci se ne objavljuju javno bez posebnog osnova ili saglasnosti učesnika, odnosno roditelja/staratelja za maloljetnika.":["The organiser and, where technically necessary, service providers used for forms, email or data storage may access the information. Information is not made public without a separate legal basis or the participant’s consent, or the parent/guardian’s consent for a minor.","Zugriff haben der Veranstalter und, soweit technisch erforderlich, Dienstleister für Formulare, E-Mail oder Datenspeicherung. Daten werden ohne gesonderte Rechtsgrundlage oder Zustimmung der teilnehmenden Person bzw. bei Minderjährigen der Eltern/des Vormunds nicht veröffentlicht."],
    "Koliko dugo se čuvaju?":["How long is information retained?","Wie lange werden die Daten gespeichert?"],
    "Podaci se čuvaju koliko je potrebno za realizaciju trke, provjeru rezultata, dodjelu priznanja i rješavanje opravdanih naknadnih upita, a zatim se brišu ili anonimiziraju, osim ako postoji zakonska obaveza za duže čuvanje.":["Information is retained for as long as needed to run the race, verify results, issue awards and handle justified follow-up requests. It is then deleted or anonymised unless a legal obligation requires longer retention.","Die Daten werden so lange gespeichert, wie es für die Durchführung des Laufs, die Prüfung der Ergebnisse, die Vergabe der Auszeichnungen und die Bearbeitung berechtigter Rückfragen erforderlich ist. Danach werden sie gelöscht oder anonymisiert, sofern keine gesetzliche Pflicht zur längeren Speicherung besteht."],
    "Tvoja prava i pitanja":["Your rights and questions","Deine Rechte und Fragen"],
    "Možeš zatražiti pristup svojim podacima, ispravku netačnih podataka ili brisanje kada za njihovo čuvanje više ne postoji opravdan razlog. Za pitanja o privatnosti obrati se organizatoru putem zvaničnog kontakt-kanala objavljenog na ovoj stranici.":["You may request access to your information, correction of inaccurate information or deletion when there is no longer a justified reason to retain it. For privacy questions, contact the organiser through the official contact channel published on this website.","Du kannst Auskunft über deine Daten, die Berichtigung unrichtiger Angaben oder die Löschung verlangen, wenn kein berechtigter Grund für die weitere Speicherung besteht. Bei Fragen zum Datenschutz wende dich über den auf dieser Website veröffentlichten offiziellen Kontaktkanal an den Veranstalter."],
    "Napomena:":["Note:","Hinweis:"],
    "Ako se prijava ili slanje rezultata bude obavljalo putem vanjskog servisa, naziv servisa i relevantne informacije o njegovoj obradi podataka bit će navedeni uz odgovarajući obrazac prije početka prikupljanja podataka.":["If registration or result submission uses an external service, the service name and relevant information about its data processing will be provided alongside the relevant form before information is collected.","Wenn für Anmeldung oder Ergebniseinreichung ein externer Dienst verwendet wird, werden dessen Name und relevante Informationen zur Datenverarbeitung vor Beginn der Datenerhebung beim jeweiligen Formular angegeben."],
    "Otvori meni":["Open menu","Menü öffnen"],
    "Zatvori meni":["Close menu","Menü schließen"],
"Organizator":["Organiser","Veranstalter"],
    "Foto: Ednan Turalić ·":["Photo: Ednan Turalić ·","Foto: Ednan Turalić ·"],
    "Moje trčanje":["My Running","Mein Laufen"],
    "Kasnije prijave: 04.01. – 15.01.2027.":["Late registration: 4 Jan – 15 Jan 2027","Späte Anmeldung: 04.01. – 15.01.2027."],
    "Pravni osnov i maloljetnici":["Legal basis and minors","Rechtsgrundlage und Minderjährige"],
    "Pravni osnov obrade i eventualna obaveza dostavljanja pojedinih podataka bit će jasno navedeni uz prijavni obrazac prije prikupljanja podataka. Za ovaj događaj saglasnost roditelja ili zakonskog staratelja obavezna je za sve učesnike mlađe od 18 godina. Zakon BiH posebno uređuje saglasnost djece mlađe od 16 godina pri neposrednom nuđenju usluga informacionog društva.":["The legal basis for processing and any obligation to provide specific information will be clearly stated with the registration form before data is collected. For this event, parental or legal guardian consent is required for all participants under 18. BiH law separately regulates consent for children under 16 when information society services are offered directly to them.","Die Rechtsgrundlage der Verarbeitung und eine etwaige Pflicht zur Bereitstellung bestimmter Daten werden vor der Datenerhebung zusammen mit dem Anmeldeformular klar angegeben. Für diese Veranstaltung ist die Zustimmung eines Elternteils oder gesetzlichen Vormunds für alle Teilnehmenden unter 18 Jahren erforderlich. Das Recht von Bosnien und Herzegowina regelt gesondert die Zustimmung von Kindern unter 16 Jahren bei direkt angebotenen Diensten der Informationsgesellschaft."],
    "Kontakt e-mail organizatora za ostvarivanje ovih prava bit će objavljen prije otvaranja prijava.":["The organiser’s contact email for exercising these rights will be published before registration opens.","Die Kontakt-E-Mail des Veranstalters zur Ausübung dieser Rechte wird vor Beginn der Anmeldung veröffentlicht."],
    "Prijavni obrazac još nije aktivan. Prije otvaranja prijava bit će dopunjeni kontakt podaci organizatora, tačan pravni osnov za pojedine obrade i naziv vanjskog servisa ako se bude koristio.":["The registration form is not active yet. Before registration opens, the organiser’s contact details, the exact legal basis for each processing activity and the name of any external service used will be added.","Das Anmeldeformular ist noch nicht aktiv. Vor Beginn der Anmeldung werden die Kontaktdaten des Veranstalters, die genaue Rechtsgrundlage der einzelnen Verarbeitungsvorgänge und gegebenenfalls der Name eines externen Dienstes ergänzt."],
    "Zakon o zaštiti ličnih podataka BiH (Službeni glasnik 12/25)":["BiH Personal Data Protection Law (Official Gazette 12/25)","Datenschutzgesetz von Bosnien und Herzegowina (Amtsblatt 12/25)"],
    "Izvor: Turistička zajednica grada Tuzla":["Source: Tuzla Tourist Board","Quelle: Tourismusverband Tuzla"],
"Foto: Plenum.ba ·":["Photo: Plenum.ba ·","Foto: Plenum.ba ·"],
    "Možeš zatražiti pristup svojim podacima, ispravku netačnih podataka ili brisanje kada za njihovo čuvanje više ne postoji opravdan razlog. Kontakt e-mail organizatora za ostvarivanje ovih prava bit će objavljen prije otvaranja prijava.":["You may request access to your information, correction of inaccurate information or deletion when there is no longer a justified reason to retain it. The organiser’s contact email for exercising these rights will be published before registration opens.","Du kannst Auskunft über deine Daten, die Berichtigung unrichtiger Angaben oder die Löschung verlangen, wenn kein berechtigter Grund für die weitere Speicherung besteht. Die Kontakt-E-Mail des Veranstalters zur Ausübung dieser Rechte wird vor Beginn der Anmeldung veröffentlicht."],
"Gračanica Trail · 22,5 km":["Gračanica Trail · 22.5 km","Gračanica Trail · 22,5 km"],
    "Prvi maratonski izazov":["First marathon-distance challenge","Erste Marathon-Distanz-Herausforderung"],
    "Tuzlanski maraton 2026.":["Tuzla Marathon 2026","Tuzla-Marathon 2026"],
"Možeš zatražiti pristup svojim podacima, ispravku, brisanje ili ograničenje obrade, kao i ostvariti pravo na prenosivost i prigovor kada su za to ispunjeni zakonski uslovi.":["You may request access to your information, rectification, erasure or restriction of processing, and exercise the rights to data portability and objection where the legal conditions are met.","Du kannst Auskunft, Berichtigung, Löschung oder Einschränkung der Verarbeitung verlangen sowie das Recht auf Datenübertragbarkeit und Widerspruch ausüben, sofern die gesetzlichen Voraussetzungen erfüllt sind."],
    "Možeš se obratiti i":["You may also contact the","Du kannst dich auch an die"],
    "Agenciji za zaštitu ličnih podataka u BiH":["Personal Data Protection Agency in BiH","Agentur für den Schutz personenbezogener Daten in Bosnien und Herzegowina"],
    "ili nadležnom sudu. Kontakt e-mail organizatora za ostvarivanje prava bit će objavljen prije otvaranja prijava.":["or the competent court. The organiser’s contact email for exercising your rights will be published before registration opens.","oder an das zuständige Gericht wenden. Die Kontakt-E-Mail des Veranstalters zur Ausübung deiner Rechte wird vor Beginn der Anmeldung veröffentlicht."],

    "Pravila i rokovi":["Rules and dates","Regeln und Termine"],
    "PRAZNIČNA TUZLA":["FESTIVE TUZLA","FESTLICHES TUZLA"],
    "DO OTVARANJA PRIJAVA":["UNTIL REGISTRATION OPENS","BIS ZUM ANMELDESTART"],
    "DANA":["DAYS","TAGE"],
    "SATI":["HOURS","STUNDEN"],
    "MINUTA":["MINUTES","MINUTEN"],
    "DOBRO JE ZNATI":["GOOD TO KNOW","GUT ZU WISSEN"],
    "Česta pitanja":["Frequently asked questions","Häufig gestellte Fragen"],
    "Najvažnije informacije prije prijave i početka aktivnosti.":["Key information before registration and the start of activities.","Die wichtigsten Informationen vor der Anmeldung und dem Beginn der Aktivitäten."],
    "Da li moram biti trkač/trkačica?":["Do I have to be a runner?","Muss ich Läufer oder Läuferin sein?"],
    "Ne. Možeš učestvovati hodanjem, planinarenjem, biciklizmom, plivanjem ili drugom prihvatljivom aktivnošću kod koje se udaljenost može vjerodostojno evidentirati.":["No. You can take part by walking, hiking, cycling, swimming or another accepted activity for which the distance can be reliably recorded.","Nein. Du kannst durch Gehen, Wandern, Radfahren, Schwimmen oder eine andere zugelassene Aktivität teilnehmen, bei der die Distanz zuverlässig erfasst werden kann."],
    "Mogu li 4 kilometra ostvariti kroz više aktivnosti?":["Can I complete the 4 kilometres through several activities?","Kann ich die 4 Kilometer mit mehreren Aktivitäten erreichen?"],
    "Da. Minimalnu udaljenost od 4 km možeš ostvariti jednom aktivnošću ili sabiranjem više aktivnosti unutar perioda koji važi za tvoju prijavu.":["Yes. You can complete the minimum distance of 4 km in one activity or by combining several activities within the period that applies to your registration.","Ja. Du kannst die Mindestdistanz von 4 km mit einer Aktivität oder durch mehrere Aktivitäten innerhalb des für deine Anmeldung geltenden Zeitraums erreichen."],
    "Koji rok važi za moj rezultat?":["Which deadline applies to my result?","Welche Frist gilt für mein Ergebnis?"],
    "Za prijave od 1. decembra 2026. do zaključno 3. januara 2027. važi glavni rok 3. januar. Za prijave od 4. do 15. januara 2027. važi produženi rok 15. januar.":["For registrations from 1 December 2026 through 3 January 2027, the main deadline is 3 January. For registrations from 4 to 15 January 2027, the extended deadline is 15 January.","Für Anmeldungen vom 1. Dezember 2026 bis einschließlich 3. Januar 2027 gilt der 3. Januar als Hauptfrist. Für Anmeldungen vom 4. bis 15. Januar 2027 gilt der 15. Januar als verlängerte Frist."],
    "Šta treba sadržavati dokaz aktivnosti?":["What should activity proof include?","Was muss der Aktivitätsnachweis enthalten?"],
    "Dokaz treba biti čitljiv i omogućiti provjeru datuma i ostvarene udaljenosti. Detaljne upute i način slanja bit će objavljeni uz obrazac za rezultate.":["The proof must be legible and allow the date and completed distance to be verified. Detailed instructions and the submission method will be published with the results form.","Der Nachweis muss lesbar sein und die Überprüfung des Datums und der zurückgelegten Distanz ermöglichen. Detaillierte Anweisungen und die Einreichungsmethode werden zusammen mit dem Ergebnisformular veröffentlicht."],
    "Mogu li učestvovati osobe mlađe od 18 godina?":["Can people under 18 participate?","Können Personen unter 18 Jahren teilnehmen?"],
    "Da, uz prethodnu saglasnost roditelja ili zakonskog staratelja. Roditelj/staratelj potvrđuje saglasnost u prijavnom obrascu i odgovoran je za primjerenost aktivnosti i nadzor.":["Yes, with prior consent from a parent or legal guardian. The parent/guardian confirms consent in the registration form and is responsible for the suitability of the activity and supervision.","Ja, mit vorheriger Zustimmung eines Elternteils oder gesetzlichen Vormunds. Der Elternteil/Vormund bestätigt die Zustimmung im Anmeldeformular und ist für die Eignung der Aktivität und die Aufsicht verantwortlich."],
    "Da li se dodjeljuje fizička medalja?":["Will a physical medal be awarded?","Wird eine physische Medaille vergeben?"],
    "Ne. Priznanja su digitalna: učesnici koji ispune uslove dobijaju digitalnu medalju i personalizovanu diplomu. Fizička medalja i štampana diploma nisu uključene.":["No. Awards are digital: participants who meet the requirements receive a digital medal and a personalised certificate. A physical medal and printed certificate are not included.","Nein. Die Auszeichnungen sind digital: Teilnehmende, die die Anforderungen erfüllen, erhalten eine digitale Medaille und eine personalisierte Urkunde. Eine physische Medaille und eine gedruckte Urkunde sind nicht enthalten."],
    "Da li moram doći u Tuzlu?":["Do I have to come to Tuzla?","Muss ich nach Tuzla kommen?"],
    "Ne. Trka je virtualna i možeš učestvovati odakle god se nalaziš, uz poštovanje pravila i rokova događaja.":["No. The race is virtual, and you can participate from wherever you are, as long as you follow the event rules and deadlines.","Nein. Der Lauf ist virtuell und du kannst von überall teilnehmen, sofern du die Veranstaltungsregeln und Fristen einhältst."],
    "Prijave od 01.12.2026.":["Registration from 1 Dec 2026","Anmeldung ab 01.12.2026."],

        "Svijet":["World","Welt"],
    "FROM TUZLA · TO THE WORLD":["FROM TUZLA · TO THE WORLD","VON TUZLA IN DIE WELT"],
"ZAJEDNICA BEZ GRANICA":["A COMMUNITY WITHOUT BORDERS","GEMEINSCHAFT OHNE GRENZEN"],
    "Jedan izazov. Cijeli svijet.":["One challenge. The whole world.","Eine Herausforderung. Die ganze Welt."],
    "Iz Tuzle šaljemo poziv ljudima svuda u svijetu. Svaka potvrđena prijava širi našu zajedničku sportsku priču.":["From Tuzla, we invite people around the world. Every approved registration expands our shared sporting story.","Von Tuzla aus laden wir Menschen auf der ganzen Welt ein. Jede bestätigte Anmeldung erweitert unsere gemeinsame Sportgeschichte."],
    "TUZLA · 2026 / 2027":["TUZLA · 2026 / 2027","TUZLA · 2026 / 2027"],
    "ZAJEDNICA U POKRETU":["A COMMUNITY IN MOTION","GEMEINSCHAFT IN BEWEGUNG"],
    "Stilizirana mapa svijeta s označenom Tuzlom":["Stylised world map highlighting Tuzla","Stilisierte Weltkarte mit markiertem Tuzla"],
    "Mapa je ilustrativna. Države se prikazuju u listi na osnovu potvrđenih prijava.":["The map is illustrative. Countries appear in the list based on approved registrations.","Die Karte dient der Illustration. Die Länder werden anhand bestätigter Anmeldungen in der Liste angezeigt."],
    "DRŽAVE":["COUNTRIES","LÄNDER"],
    "zastupljene u zajednici":["represented in the community","in der Gemeinschaft vertreten"],
    "UČESNICI":["PARTICIPANTS","TEILNEHMENDE"],
    "s navedenom državom":["with a country provided","mit angegebener Länderzugehörigkeit"],
    "Odakle se pokrećemo?":["Where are we moving from?","Von wo aus starten wir?"],
    "Potvrđene prijave":["Approved registrations","Bestätigte Anmeldungen"],
    "Lista država bit će prikazana nakon potvrde prvih prijava.":["The country list will appear after the first registrations are approved.","Die Länderliste erscheint, sobald die ersten Anmeldungen bestätigt wurden."],
    "Podaci se automatski osvježavaju iz evidencije potvrđenih učesnika.":["Data is automatically refreshed from the approved participant records.","Die Daten werden automatisch anhand der bestätigten Teilnehmenden aktualisiert."],
    "Zajednica širom svijeta":["Community around the world","Gemeinschaft weltweit"],
  };


  Object.assign(translations, {
    "TUZLA · ZIMSKA PRIČA": ["TUZLA · A WINTER STORY","TUZLA · EINE WINTERGESCHICHTE"],
    "Zimska čarolija počinje.": ["The winter magic begins.","Der Winterzauber beginnt."],
    "Pripremamo stazu za novi početak.": ["We’re preparing the route for a fresh start.","Wir bereiten die Strecke für einen neuen Anfang vor."],
    "Pripremamo zimsku atmosferu": ["Preparing the winter atmosphere","Winterstimmung wird vorbereitet"],
    "Preskoči uvod": ["Skip intro","Einführung überspringen"],
    "Učešće": ["Participation","Teilnahme"],
    "Prijava": ["Registration","Anmeldung"],
    "Tema": ["Theme","Darstellung"],
    "Odaberi jezik": ["Choose language","Sprache wählen"],
    "TUZLA, BOSNA I HERCEGOVINA": ["TUZLA, BOSNIA AND HERZEGOVINA","TUZLA, BOSNIEN UND HERZEGOWINA"],
    "Pokreni se.": ["Get moving.","Beweg dich."],
    "U novu godinu.": ["Into the New Year.","Ins neue Jahr."],
    "Kako učestvovati": ["How to take part","So kannst du teilnehmen"],
    "Iz Tuzle, pokret za cijeli svijet.": ["From Tuzla, a movement for the whole world.","Aus Tuzla, eine Bewegung für die ganze Welt."],
    "OTVORENO ZA SVE":["OPEN TO EVERYONE","FÜR ALLE OFFEN"],
    "TUZLA · 2026 / 2027":["TUZLA · 2026 / 2027","TUZLA · 2026 / 2027"],
    "MINIMALNI CILJ":["MINIMUM GOAL","MINDESTZIEL"],
    "KOTIZACIJA":["ENTRY FEE","TEILNAHMEGEBÜHR"],
    "UČEŠĆE":["PARTICIPATION","TEILNAHME"],
    "VIRTUALNI SPORTSKI IZAZOV": ["VIRTUAL SPORTS CHALLENGE","VIRTUELLE SPORTLICHE HERAUSFORDERUNG"],
    "Minimalna udaljenost": ["Minimum distance","Mindestdistanz"],
    "Kotizacija": ["Entry fee","Startgebühr"],
    "Besplatno": ["Free","Kostenlos"],
    "Bez granica": ["No boundaries","Ohne Grenzen"],
    "Jedan izazov. Tvoj način. Tvoj tempo.": ["One challenge. Your way. Your pace.","Eine Herausforderung. Dein Weg. Dein Tempo."],
    "Minimalno za završetak": ["Minimum to finish","Mindestdistanz zum Abschluss"],
    "Učešće bez kotizacije": ["No entry fee","Keine Teilnahmegebühr"],
    "Cijeli svijet": ["The whole world","Die ganze Welt"],
    "Učestvuj odakle god želiš": ["Take part from wherever you are","Nimm teil, wo immer du bist"],
    "Digitalne nagrade": ["Digital awards","Digitale Auszeichnungen"],
    "Digitalna priznanja za sve koji završe izazov": ["Digital awards for everyone who completes the challenge","Digitale Auszeichnungen für alle, die die Herausforderung abschließen"],
    "ORGANIZATOR TRKE": ["RACE ORGANISER","VERANSTALTER DES LAUFS"],
    "Rekreativni trkač · ARK Gračanica": ["Recreational runner · ARK Gračanica","Freizeitläufer · ARK Gračanica"],
    "Vrijeme na trailu": ["Trail finish time","Trail-Zielzeit"],
    "Polumaraton · Tuzla 2026.": ["Half marathon · Tuzla 2026","Halbmarathon · Tuzla 2026"],
    "PRVO IZDANJE": ["FIRST EDITION","ERSTE AUSGABE"],
    "VIRTUALNA NOVOGODIŠNJA TRKA": ["VIRTUAL NEW YEAR’S RACE","VIRTUELLER NEUJAHRSLAUF"],
    "PRVA VIRTUALNA NOVOGODIŠNJA TRKA": ["THE FIRST VIRTUAL NEW YEAR’S RACE","DER ERSTE VIRTUELLE NEUJAHRSLAUF"],
    "Pokret": ["Movement","Bewegung"],
    "spaja.": ["connects.","verbindet."],
    "Jedna zajednička ideja — da novu godinu dočekamo aktivno, povezani i bez granica.": ["One shared idea — to welcome the New Year actively, connected and without boundaries.","Eine gemeinsame Idee — das neue Jahr aktiv, verbunden und grenzenlos zu begrüßen."],
    "TRČANJE": ["RUNNING","LAUFEN"],
    "HODANJE · PLANINARENJE · PLIVANJE · BICIKLIZAM": ["WALKING · HIKING · SWIMMING · CYCLING","GEHEN · WANDERN · SCHWIMMEN · RADFAHREN"],
    "DOBRO DOŠLI": ["WELCOME","WILLKOMMEN"],
    "Iz Tuzle šaljemo poziv": ["From Tuzla, we send an invitation","Aus Tuzla senden wir eine Einladung"],
    "svijetu.": ["to the world.","an die Welt."],
    "Ovo nije trka koja traži jedno mjesto okupljanja. Ovo je zajednički izazov koji svako završava na svojoj stazi.": ["This is not a race that requires one meeting point. It is a shared challenge that everyone completes on their own route.","Dies ist kein Lauf mit einem gemeinsamen Treffpunkt. Es ist eine gemeinsame Herausforderung, die alle auf ihrer eigenen Strecke absolvieren."],
    "Ideja je jednostavna: povezati ljude kroz kretanje, podstaći zdrave navike i pokazati da zajednički cilj ne poznaje granice. Bilo da trčiš gradskim ulicama, hodaš planinskom stazom ili biraš drugu priznatu aktivnost, dio si iste novogodišnje priče.": ["The idea is simple: connect people through movement, encourage healthy habits and show that a shared goal has no borders. Whether you run city streets, walk a mountain trail or choose another accepted activity, you are part of the same New Year’s story.","Die Idee ist einfach: Menschen durch Bewegung verbinden, gesunde Gewohnheiten fördern und zeigen, dass ein gemeinsames Ziel keine Grenzen kennt. Ob du durch die Stadt läufst, auf einem Bergpfad wanderst oder eine andere zugelassene Aktivität wählst – du bist Teil derselben Neujahrsgeschichte."],
    "Na istoj smo stazi, gdje god da smo.": ["We are on the same route, wherever we are.","Wir sind auf derselben Strecke, wo immer wir auch sind."],
    "Kako učestvovati?": ["How to take part","Wie kannst du teilnehmen?"],
    "Četiri jednostavna koraka dijele te od završetka novogodišnjeg izazova.": ["Four simple steps stand between you and completing the New Year’s challenge.","Vier einfache Schritte trennen dich vom Abschluss der Neujahrsherausforderung."],
    "Prijavi se": ["Register","Melde dich an"],
    "Popuni online prijavu tokom perioda registracije i sačuvaj potvrdu prijave.": ["Complete the online registration during the registration period and keep your confirmation.","Fülle während des Anmeldezeitraums die Online-Anmeldung aus und bewahre deine Bestätigung auf."],
    "Pokreni se": ["Get moving","Komm in Bewegung"],
    "Odaberi trčanje, hodanje, biciklizam, plivanje ili drugu prihvatljivu aktivnost.": ["Choose running, walking, cycling, swimming or another accepted activity.","Wähle Laufen, Gehen, Radfahren, Schwimmen oder eine andere zugelassene Aktivität."],
    "Skupi 4 kilometra": ["Complete 4 kilometres","Sammle 4 Kilometer"],
    "Minimum možeš ostvariti jednom aktivnošću ili zbirom više aktivnosti u svom roku.": ["You can reach the minimum in one activity or by combining several activities within your deadline.","Du kannst die Mindestdistanz mit einer Aktivität oder durch das Zusammenzählen mehrerer Aktivitäten innerhalb deiner Frist erreichen."],
    "Pošalji dokaz": ["Submit your proof","Reiche deinen Nachweis ein"],
    "Dostavi vjerodostojan dokaz aktivnosti i ostvari pravo na digitalnu medalju i diplomu.": ["Submit credible proof of your activity to qualify for a digital medal and certificate.","Reiche einen glaubwürdigen Aktivitätsnachweis ein, um eine digitale Medaille und Urkunde zu erhalten."],
    "Pokret nema samo jedan oblik.": ["Movement takes many forms.","Bewegung kennt viele Formen."],
    "Odaberi aktivnost koja ti odgovara. Važno je da se udaljenost može vjerodostojno evidentirati.": ["Choose the activity that suits you. The distance must be verifiably recorded.","Wähle die Aktivität, die zu dir passt. Die Distanz muss zuverlässig dokumentiert werden können."],
    "Cestovno · staze": ["Road · trails","Straße · Trails"],
    "Šetnja · planinarenje": ["Walking · hiking","Spazieren · Wandern"],
    "Cestovni · brdski biciklizam": ["Road · mountain biking","Straßenrad · Mountainbike"],
    "Bazen · otvorena voda": ["Pool · open water","Becken · Freiwasser"],
    "Planinarenje": ["Hiking","Wandern"],
    "Staze · usponi": ["Trails · ascents","Wanderwege · Anstiege"],
    "Ostale aktivnosti": ["Other activities","Weitere Aktivitäten"],
    "U skladu s pravilima": ["Subject to the rules","Gemäß den Regeln"],
    "Napomena: priznaju se i druge sportske ili fizičke aktivnosti kod kojih se može prikazati ostvarena udaljenost. Za feratu i slične aktivnosti dostavi vjerodostojan dokaz pređene rute.": ["Note: other sports or physical activities are also accepted when the distance can be demonstrated. For via ferrata and similar activities, submit credible proof of the route completed.","Hinweis: Auch andere sportliche oder körperliche Aktivitäten werden anerkannt, sofern die zurückgelegte Distanz nachgewiesen werden kann. Für Klettersteige und ähnliche Aktivitäten ist ein glaubwürdiger Nachweis der Route einzureichen."],
    "Pravila trke": ["Race rules","Laufregeln"],
    "Pravila važe jednako za sve učesnike. Pročitaj ih prije početka aktivnosti kako bi tvoj rezultat mogao biti potvrđen.": ["The rules apply equally to everyone. Read them before starting so your result can be verified.","Die Regeln gelten für alle Teilnehmenden gleichermaßen. Lies sie vor Beginn deiner Aktivität, damit dein Ergebnis bestätigt werden kann."],
    "Uslovi i distanca": ["Eligibility and distance","Teilnahmebedingungen und Distanz"],
    "Ko može učestvovati, koje aktivnosti se priznaju i kada se ostvaruje minimum.": ["Who can take part, which activities count and when the minimum must be completed.","Wer teilnehmen kann, welche Aktivitäten anerkannt werden und bis wann die Mindestdistanz erreicht werden muss."],
    "Minimalna udaljenost – 4 km": ["Minimum distance – 4 km","Mindestdistanz – 4 km"],
    "Za završetak izazova potrebno je ostvariti najmanje 4 kilometra. Udaljenost možeš ostvariti jednom aktivnošću ili sabiranjem više aktivnosti u roku koji važi za tvoju prijavu.": ["To complete the challenge, you must cover at least 4 kilometres. You can do this in one activity or by combining several activities within the deadline that applies to your registration.","Um die Herausforderung abzuschließen, musst du mindestens 4 Kilometer zurücklegen. Dies ist mit einer Aktivität oder durch das Zusammenzählen mehrerer Aktivitäten innerhalb der für deine Anmeldung geltenden Frist möglich."],
    "Priznate aktivnosti": ["Accepted activities","Anerkannte Aktivitäten"],
    "Prihvataju se trčanje, trčanje po stazama, hodanje, planinarenje, ferata, biciklizam, plivanje i druge sportske ili fizičke aktivnosti kod kojih se može vjerodostojno utvrditi pređena udaljenost.": ["Running, trail running, walking, hiking, via ferrata, cycling, swimming and other sports or physical activities are accepted when the distance can be credibly verified.","Anerkannt werden Laufen, Trailrunning, Gehen, Wandern, Klettersteig, Radfahren, Schwimmen und andere sportliche oder körperliche Aktivitäten, bei denen die zurückgelegte Distanz glaubwürdig nachgewiesen werden kann."],
    "Period za ostvarenje distance": ["Distance completion period","Zeitraum für die Distanz"],
    "Aktivnosti se priznaju u periodima navedenim u sekciji Rokovi. Učesnici prijavljeni najkasnije 03.01.2027. završavaju do 03.01.2027, a učesnici koji se prijave od 04.01. do 15.01.2027. završavaju do 15.01.2027.": ["Activities count only during the periods listed in the Deadlines section. Participants registered by 3 January 2027 must finish by 3 January; those registering from 4 to 15 January must finish by 15 January 2027.","Aktivitäten zählen nur innerhalb der im Abschnitt Fristen genannten Zeiträume. Teilnehmende, die sich bis zum 03.01.2027 anmelden, müssen bis zum 03.01. abschließen; Anmeldungen vom 04. bis 15.01.2027 müssen bis zum 15.01. abgeschlossen sein."],
    "Evidencija i fer učešće": ["Proof and fair participation","Nachweis und faires Mitmachen"],
    "Kako se potvrđuju aktivnosti i šta se smatra ispravnim rezultatom.": ["How activities are verified and what counts as a valid result.","Wie Aktivitäten überprüft werden und was als gültiges Ergebnis gilt."],
    "Dokaz o aktivnosti": ["Activity proof","Aktivitätsnachweis"],
    "Za svaku prijavljenu aktivnost dostavi čitljiv dokaz na kojem se mogu provjeriti datum i udaljenost. Prihvataju se zapisi iz sportskih aplikacija ili uređaja, GPS trag, snimak ekrana uređaja ili drugi vjerodostojan dokaz.": ["For each activity, submit readable proof showing the date and distance. Records from sports apps or devices, GPS tracks, device screenshots or other credible evidence are accepted.","Reiche für jede Aktivität einen lesbaren Nachweis ein, auf dem Datum und Distanz überprüft werden können. Akzeptiert werden Aufzeichnungen aus Sport-Apps oder Geräten, GPS-Tracks, Screenshots oder andere glaubwürdige Nachweise."],
    "Sabiranje više aktivnosti": ["Combining activities","Mehrere Aktivitäten zusammenzählen"],
    "Ako minimum ostvaruješ kroz više treninga, dostavi dokaz za svaku aktivnost koju uračunavaš. Ista aktivnost ili ista udaljenost ne može se prijaviti više puta.": ["If you reach the minimum through several sessions, submit proof for each activity you include. The same activity or distance cannot be submitted more than once.","Wenn du die Mindestdistanz mit mehreren Einheiten erreichst, reiche für jede angerechnete Aktivität einen Nachweis ein. Dieselbe Aktivität oder Distanz darf nicht mehrfach eingereicht werden."],
    "Samostalno i pošteno učešće": ["Independent and fair participation","Eigenständige und faire Teilnahme"],
    "Učesnik mora lično ostvariti svaku prijavljenu aktivnost. Nije dozvoljeno lažiranje, mijenjanje ili umnožavanje rezultata, niti uračunavanje udaljenosti pređene motornim vozilom.": ["Participants must personally complete every submitted activity. Falsifying, altering or duplicating results, or counting distance covered by a motor vehicle, is not permitted.","Teilnehmende müssen jede eingereichte Aktivität selbst absolvieren. Das Fälschen, Verändern oder Vervielfältigen von Ergebnissen sowie das Anrechnen von Strecken, die mit einem Kraftfahrzeug zurückgelegt wurden, ist nicht erlaubt."],
    "Nema propisanog tempa": ["No required pace","Kein vorgeschriebenes Tempo"],
    "Ne postoji minimalna brzina niti vremensko ograničenje za pojedinačnu aktivnost. Hodanje je dozvoljeno, a cilj je sigurno ostvariti ukupno najmanje 4 km u svom roku.": ["There is no minimum speed or time limit for an individual activity. Walking is allowed; the goal is to safely complete at least 4 km within your deadline.","Für einzelne Aktivitäten gibt es weder eine Mindestgeschwindigkeit noch ein Zeitlimit. Gehen ist erlaubt. Ziel ist es, innerhalb deiner Frist sicher mindestens 4 km zurückzulegen."],
    "Sigurnost i odgovorno ponašanje": ["Safety and responsible conduct","Sicherheit und verantwortungsvolles Verhalten"],
    "Biraj rutu i intenzitet u skladu sa svojim mogućnostima. Poštuj saobraćajne propise i lokalna pravila, pazi na druge učesnike u prostoru, nosi odjeću u kojoj si vidljiv kada je potrebno i prilagodi aktivnost vremenskim uslovima.": ["Choose a route and intensity that match your abilities. Follow traffic and local rules, look out for others, wear visible clothing when needed and adapt your activity to the weather.","Wähle eine Route und Intensität, die deinen Fähigkeiten entsprechen. Beachte Verkehrs- und örtliche Regeln, achte auf andere, trage bei Bedarf gut sichtbare Kleidung und passe deine Aktivität den Wetterbedingungen an."],
    "Slanje rezultata i priznanja": ["Submitting results and awards","Ergebnisse einreichen und Auszeichnungen"],
    "Dokaze pošalji najkasnije do roka koji važi za tvoju prijavu. Nakon provjere ispunjenih uslova, učesnik dobija pravo na digitalnu medalju i diplomu. Fizičke nagrade se ne dodjeljuju.": ["Submit proof by the deadline that applies to your registration. Once the requirements have been verified, participants qualify for a digital medal and certificate. No physical awards are provided.","Reiche deine Nachweise spätestens bis zur für deine Anmeldung geltenden Frist ein. Nach Prüfung der Anforderungen erhalten Teilnehmende eine digitale Medaille und Urkunde. Physische Auszeichnungen werden nicht vergeben."],
    "Besplatno i virtualno učešće": ["Free virtual participation","Kostenlose virtuelle Teilnahme"],
    "Učešće je potpuno besplatno i možeš učestvovati iz bilo koje države. Nema zajedničkog fizičkog starta — aktivnost obavljaš na lokaciji koju sam odabereš.": ["Participation is completely free and open to people in any country. There is no shared in-person start; you complete the activity at a location of your choice.","Die Teilnahme ist vollständig kostenlos und aus jedem Land möglich. Es gibt keinen gemeinsamen Start vor Ort – du absolvierst deine Aktivität an einem Ort deiner Wahl."],
    "Važno:": ["Important:","Wichtig:"],
    "Organizator može zatražiti dodatno pojašnjenje ili dokaz ako dostavljena evidencija nije čitljiva ili se iz nje ne mogu potvrditi datum i udaljenost.": ["The organiser may request clarification or additional proof if the submitted record is unreadable or does not confirm the date and distance.","Der Veranstalter kann eine Erläuterung oder einen zusätzlichen Nachweis anfordern, wenn die eingereichte Aufzeichnung unleserlich ist oder Datum und Distanz nicht bestätigt werden können."],
    "Medalja i diploma za uspješno završen izazov.": ["A medal and certificate for completing the challenge.","Eine Medaille und Urkunde für die erfolgreich abgeschlossene Herausforderung."],
    "Svaki učesnik koji ispuni pravila i dostavi potvrdu o najmanje 4 km dobija digitalnu medalju i personalizovanu diplomu.": ["Every participant who meets the rules and provides proof of at least 4 km receives a digital medal and a personalised certificate.","Alle Teilnehmenden, die die Regeln erfüllen und mindestens 4 km nachweisen, erhalten eine digitale Medaille und eine personalisierte Urkunde."],
    "Otvori prikaz ↗": ["Open preview ↗","Vorschau öffnen ↗"],
    "PRIZNANJE ZA FINIŠERA": ["FINISHER AWARD","FINISHER-AUSZEICHNUNG"],
    "Digitalna uspomena na završeni izazov. Dodjeljuje se nakon provjere dostavljenih aktivnosti.": ["A digital keepsake marking the completed challenge. Awarded after submitted activities have been verified.","Eine digitale Erinnerung an die abgeschlossene Herausforderung. Sie wird nach Prüfung der eingereichten Aktivitäten vergeben."],
    "PERSONALIZOVANO PRIZNANJE": ["PERSONALISED AWARD","PERSONALISIERTE AUSZEICHNUNG"],
    "Digitalna diploma": ["Digital certificate","Digitale Urkunde"],
    "Diploma s imenom učesnika kao potvrda uspješno završenog novogodišnjeg izazova.": ["A certificate bearing the participant’s name as proof of completing the New Year’s challenge.","Eine Urkunde mit dem Namen der teilnehmenden Person als Nachweis für den erfolgreichen Abschluss der Neujahrsherausforderung."],
    "Priznanja se dostavljaju u digitalnom obliku. Fizička medalja i štampana diploma nisu uključene.": ["Awards are delivered in digital format. A physical medal and printed certificate are not included.","Die Auszeichnungen werden digital bereitgestellt. Eine physische Medaille und eine gedruckte Urkunde sind nicht enthalten."],
    "Jesi li spreman/spremna": ["Are you ready","Bist du bereit"],
    "da se pokreneš?": ["to get moving?","loszulegen?"],
    "Prijave se otvaraju 1. decembra 2026. godine. Pripremi se, odaberi svoju aktivnost i pridruži se učesnicima iz cijelog svijeta.": ["Registration opens on 1 December 2026. Get ready, choose your activity and join participants from around the world.","Die Anmeldung beginnt am 1. Dezember 2026. Bereite dich vor, wähle deine Aktivität und mach gemeinsam mit Teilnehmenden aus aller Welt mit."],
    "Prijava od 01.12.2026.": ["Register from 1 Dec 2026","Anmeldung ab 01.12.2026."],
    "Pročitaj pravila": ["Read the rules","Regeln lesen"],
    "Učešće je potpuno besplatno · Minimalna udaljenost 4 km": ["Participation is completely free · Minimum distance 4 km","Die Teilnahme ist kostenlos · Mindestdistanz 4 km"],
    "Vidimo se na stazi.": ["See you on the route.","Wir sehen uns auf der Strecke."],
    "Prijavni obrazac bit će dostupan od 01.12.2026. Obrazac za slanje rezultata bit će objavljen prije početka aktivnosti. Zvanični linkovi i kontakt organizatora bit će postavljeni ovdje čim budu potvrđeni.": ["The registration form will be available from 1 December 2026. The results submission form will be published before activities begin. Official links and the organiser’s contact details will be added here once confirmed.","Das Anmeldeformular ist ab dem 01.12.2026 verfügbar. Das Formular zur Ergebniseinreichung wird vor Beginn der Aktivitäten veröffentlicht. Offizielle Links und Kontaktdaten des Veranstalters werden hier ergänzt, sobald sie bestätigt sind."],
    "PRIJAVE": ["REGISTRATION","ANMELDUNG"],
    "Obrazac uskoro": ["Form coming soon","Formular folgt"],
    "SLANJE REZULTATA": ["RESULT SUBMISSION","ERGEBNISEINREICHUNG"],
    "Obrazac će biti objavljen": ["Form will be published","Formular wird veröffentlicht"],
    "ORGANIZACIJA": ["ORGANISATION","ORGANISATION"],
    "ISTRAŽI": ["EXPLORE","ENTDECKEN"],
    "Pravila": ["Rules","Regeln"],
    "Važni datumi": ["Important dates","Wichtige Termine"],
    "UČESTVUJ": ["TAKE PART","MITMACHEN"],
    "Kontakt": ["Contact","Kontakt"],
    "Nagrade": ["Awards","Auszeichnungen"],
    "POKRENI SE.": ["GET MOVING.","KOMM IN BEWEGUNG."],
    "GDJE GOD DA SI.": ["WHEREVER YOU ARE.","WO IMMER DU BIST."],
    "SEKUNDI": ["SECONDS","SEKUNDEN"],
    "Moram li koristiti sportski sat ili određenu aplikaciju?":["Do I need a sports watch or a specific app?","Muss ich eine Sportuhr oder eine bestimmte App verwenden?"],
    "Ne. Možeš koristiti aplikaciju ili uređaj koji vjerodostojno bilježi aktivnost. Važno je da dokaz jasno prikazuje datum i ostvarenu udaljenost.":["No. You can use any app or device that reliably records your activity. The evidence must clearly show the date and distance covered.","Nein. Du kannst eine App oder ein Gerät verwenden, das deine Aktivität zuverlässig aufzeichnet. Der Nachweis muss das Datum und die zurückgelegte Distanz deutlich zeigen."],
    "Šta ako ne mogu poslati dokaz ili je fajl prevelik?":["What if I cannot submit the evidence or the file is too large?","Was ist, wenn ich den Nachweis nicht senden kann oder die Datei zu groß ist?"],
    "Provjeri da je fajl u JPG, PNG, WEBP ili PDF formatu i da ne prelazi 10 MB. Ako problem ostane, javi se organizatoru putem kontakt-forme i opiši poteškoću.":["Make sure the file is in JPG, PNG, WEBP or PDF format and is no larger than 10 MB. If the problem persists, contact the organiser using the contact form and describe the issue.","Prüfe, ob die Datei im JPG-, PNG-, WEBP- oder PDF-Format vorliegt und höchstens 10 MB groß ist. Wenn das Problem weiterhin besteht, kontaktiere den Veranstalter über das Kontaktformular und beschreibe das Problem."],
    "Šta ako sam pogrešno unio/la udaljenost ili datum?":["What if I entered the wrong distance or date?","Was ist, wenn ich eine falsche Distanz oder ein falsches Datum eingegeben habe?"],
    "Nemoj slati netačne podatke. Ako si već poslao/la aktivnost, obrati se organizatoru i navedi jedinstveni kod učesnika te šta treba ispraviti. Ne šalji pristupni token u poruci.":["Do not submit incorrect information. If you have already submitted the activity, contact the organiser, provide your participant code and explain what needs correcting. Do not send your access token in the message.","Übermittle keine falschen Angaben. Wenn du die Aktivität bereits eingereicht hast, wende dich an den Veranstalter, nenne deinen Teilnahmecode und beschreibe die notwendige Korrektur. Sende deinen Zugangstoken nicht in der Nachricht."],
    "Gdje mogu pronaći svoj kod i pristupni token?":["Where can I find my code and access token?","Wo finde ich meinen Code und Zugangstoken?"],
    "Sačuvaj podatke prikazane nakon registracije. Potrebni su za privatnu provjeru statusa i slanje aktivnosti. Pristupni token nemoj dijeliti s drugim osobama.":["Keep the details shown after registration. They are needed to check your status privately and submit activities. Do not share your access token with anyone.","Bewahre die nach der Anmeldung angezeigten Daten auf. Du benötigst sie zur privaten Statusabfrage und zum Einreichen von Aktivitäten. Teile deinen Zugangstoken mit niemandem."],
    "Prijavi se na":["Register for the","Melde dich für die"],
    "novogodišnji izazov.":["New Year challenge.","Neujahrs-Challenge an."],
    "Registracijski sistem je pripremljen. Prijave će biti aktivirane nakon završne provjere informacija o zaštiti ličnih podataka.":["The registration system is ready. Registration will be enabled after the final review of the personal data protection information.","Das Anmeldesystem ist vorbereitet. Die Anmeldung wird nach der abschließenden Prüfung der Datenschutzinformationen freigeschaltet."],
    "Registracijski obrazac":["Registration form","Anmeldeformular"],
    "Besplatno učešće · Minimalna udaljenost 4 km":["Free participation · Minimum distance 4 km","Kostenlose Teilnahme · Mindestdistanz 4 km"],
    "PRIJAVA UČESNIKA · 2026/2027":["PARTICIPANT REGISTRATION · 2026/2027","ANMELDUNG · 2026/2027"],
    "Podaci za registraciju":["Registration details","Anmeldedaten"],
    "Ovo je pripremljeni prikaz budućeg obrasca. Slanje prijava trenutno nije aktivno i podaci se ne šalju u bazu.":["This is a preview of the upcoming form. Registration submission is currently disabled and no data is sent to the database.","Dies ist eine Vorschau des zukünftigen Formulars. Die Anmeldung ist derzeit deaktiviert und es werden keine Daten an die Datenbank gesendet."],
    "Registracija još nije aktivirana.":["Registration is not yet enabled.","Die Anmeldung ist noch nicht freigeschaltet."],
    "Obrazac će biti omogućen nakon završetka provjere politike privatnosti i pratećih informacija.":["The form will be enabled after the privacy policy and related information have been reviewed.","Das Formular wird freigeschaltet, sobald die Datenschutzerklärung und die zugehörigen Informationen geprüft wurden."],
    "IME I PREZIME *":["FULL NAME *","VOR- UND NACHNAME *"],
    "Ime i prezime":["Full name","Vor- und Nachname"],
    "E-MAIL ADRESA *":["EMAIL ADDRESS *","E-MAIL-ADRESSE *"],
    "GRAD / MJESTO":["CITY / PLACE","STADT / ORT"],
    "Npr. Tuzla":["e.g. Tuzla","z. B. Tuzla"],
    "DRŽAVA":["COUNTRY","LAND"],
    "Npr. Bosna i Hercegovina":["e.g. Bosnia and Herzegovina","z. B. Bosnien und Herzegowina"],
    "Učesnik/ca je mlađi/a od 18 godina.":["The participant is under 18 years old.","Die teilnehmende Person ist unter 18 Jahre alt."],
    "IME I PREZIME RODITELJA / STARATELJA *":["PARENT / GUARDIAN FULL NAME *","VOLLSTÄNDIGER NAME DES ELTERNTEILS / ERZIEHUNGSBERECHTIGTEN *"],
    "E-MAIL RODITELJA / STARATELJA *":["PARENT / GUARDIAN EMAIL *","E-MAIL DES ELTERNTEILS / ERZIEHUNGSBERECHTIGTEN *"],
    "Potvrđujem da sam roditelj/staratelj i dajem saglasnost za učešće maloljetne osobe.":["I confirm that I am the parent/guardian and consent to the minor’s participation.","Ich bestätige, dass ich Elternteil/Erziehungsberechtigte:r bin und der Teilnahme der minderjährigen Person zustimme."],
    "i saglasan/na sam s obradom podataka za organizaciju događaja. *":["and agree to the processing of my data for event organisation. *","und stimme der Verarbeitung meiner Daten zur Organisation der Veranstaltung zu. *"],
    "i prihvatam":["and accept the","und akzeptiere die"],
    ". *":[". *",". *"],
    "POŠALJI PRIJAVU":["SUBMIT REGISTRATION","ANMELDUNG ABSENDEN"],
    "Prijave još nisu otvorene.":["Registration is not open yet.","Die Anmeldung ist noch nicht geöffnet."],
    "TVOJ REZULTAT · DOKAZ AKTIVNOSTI":["YOUR RESULT · ACTIVITY EVIDENCE","DEIN ERGEBNIS · AKTIVITÄTSNACHWEIS"],
    "Pošalji svoju aktivnost":["Submit your activity","Reiche deine Aktivität ein"],
    "Nakon odobrene registracije, ovdje ćeš moći prijaviti trčanje, hodanje, planinarenje, biciklizam, plivanje ili drugu aktivnost i dostaviti dokaz.":["After your registration is approved, you will be able to submit running, walking, hiking, cycling, swimming or another activity here, together with its evidence.","Nach Genehmigung deiner Anmeldung kannst du hier Laufen, Gehen, Wandern, Radfahren, Schwimmen oder eine andere Aktivität samt Nachweis einreichen."],
    "Slanje aktivnosti još nije aktivirano.":["Activity submission is not yet enabled.","Das Einreichen von Aktivitäten ist noch nicht freigeschaltet."],
    "JEDINSTVENI KOD UČESNIKA *":["UNIQUE PARTICIPANT CODE *","EINDEUTIGER TEILNEHMERCODE *"],
    "Npr. VNT27-000001":["e.g. VNT27-000001","z. B. VNT27-000001"],
    "PRISTUPNI TOKEN *":["ACCESS TOKEN *","ZUGANGSTOKEN *"],
    "Token dobijen prilikom registracije":["Token received during registration","Bei der Anmeldung erhaltener Token"],
    "VRSTA AKTIVNOSTI *":["ACTIVITY TYPE *","AKTIVITÄTSART *"],
    "Druga aktivnost":["Other activity","Andere Aktivität"],
    "PREĐENA UDALJENOST (KM) *":["DISTANCE COMPLETED (KM) *","ZURÜCKGELEGTE DISTANZ (KM) *"],
    "Npr. 2.50":["e.g. 2.50","z. B. 2,50"],
    "DATUM AKTIVNOSTI *":["ACTIVITY DATE *","DATUM DER AKTIVITÄT *"],
    "DOKAZ AKTIVNOSTI * (JPG, PNG, WEBP ILI PDF · MAX 10 MB)":["ACTIVITY EVIDENCE * (JPG, PNG, WEBP OR PDF · MAX 10 MB)","AKTIVITÄTSNACHWEIS * (JPG, PNG, WEBP ODER PDF · MAX. 10 MB)"],
    "NAPOMENA (OPCIONALNO)":["NOTE (OPTIONAL)","ANMERKUNG (OPTIONAL)"],
    "Kratka napomena za organizatora":["A short note for the organiser","Eine kurze Nachricht an den Veranstalter"],
    "Potvrđujem da su uneseni podaci tačni i da dostavljeni dokaz pripada prijavljenoj aktivnosti. *":["I confirm that the information entered is accurate and that the submitted evidence belongs to the activity reported. *","Ich bestätige, dass die eingegebenen Angaben korrekt sind und der eingereichte Nachweis zur angegebenen Aktivität gehört. *"],
    "POŠALJI AKTIVNOST NA PROVJERU":["SUBMIT ACTIVITY FOR REVIEW","AKTIVITÄT ZUR PRÜFUNG EINREICHEN"],
    "Obrazac je trenutno u pripremi.":["The form is currently being prepared.","Das Formular wird derzeit vorbereitet."],
    "OD DOKAZA DO PRIZNANJA":["FROM EVIDENCE TO RECOGNITION","VOM NACHWEIS ZUR AUSZEICHNUNG"],
    "Šta se dešava nakon slanja aktivnosti?":["What happens after submitting an activity?","Was geschieht nach dem Einreichen einer Aktivität?"],
    "Svaki rezultat prolazi kroz pregled kako bi evidencija bila jasna i jednaka za sve učesnike.":["Every result is reviewed to ensure records are clear and consistent for all participants.","Jedes Ergebnis wird geprüft, damit die Aufzeichnungen für alle Teilnehmenden klar und einheitlich sind."],
    "Pošalješ aktivnost":["Submit your activity","Reiche deine Aktivität ein"],
    "Uneseš vrstu aktivnosti, datum i udaljenost te priložiš čitljiv dokaz.":["Enter the activity type, date and distance, then attach readable evidence.","Gib die Aktivitätsart, das Datum und die Distanz ein und füge einen gut lesbaren Nachweis hinzu."],
    "Organizator pregleda dokaz":["The organiser reviews the evidence","Der Veranstalter prüft den Nachweis"],
    "Provjeravaju se podaci i usklađenost aktivnosti s pravilima i rokovima.":["The details are checked against the event rules and deadlines.","Die Angaben und die Übereinstimmung der Aktivität mit den Regeln und Fristen werden geprüft."],
    "Dobiješ status":["Receive a status","Du erhältst einen Status"],
    "Nakon pregleda aktivnost se označava kao odobrena ili odbijena. Status možeš provjeriti na ovoj stranici.":["After review, the activity is marked as approved or rejected. You can check its status on this page.","Nach der Prüfung wird die Aktivität als genehmigt oder abgelehnt markiert. Deinen Status kannst du auf dieser Seite überprüfen."],
    "Skupljaš kilometre":["Accumulate kilometres","Sammle Kilometer"],
    "Odobrene udaljenosti se sabiraju. Nakon najmanje 4 km u važećem roku ispunjavaš uslov za digitalno priznanje.":["Approved distances are added together. Once you reach at least 4 km within your applicable period, you qualify for a digital award.","Genehmigte Distanzen werden addiert. Sobald du innerhalb deines gültigen Zeitraums mindestens 4 km erreichst, erfüllst du die Voraussetzung für eine digitale Auszeichnung."],
    "Pregled se obavlja prema pravilima događaja. Slanje aktivnosti samo po sebi ne znači da je rezultat već odobren.":["Reviews are conducted according to the event rules. Submitting an activity does not mean the result has already been approved.","Die Prüfung erfolgt gemäß den Veranstaltungsregeln. Das Einreichen einer Aktivität bedeutet nicht, dass das Ergebnis bereits genehmigt wurde."],
    "Provjeri svoju digitalnu medalju":["Check your digital medal","Prüfe deine digitale Medaille"],
    "VIRTUALNA":["VIRTUAL","VIRTUELLER"],
    "NOVOGODIŠNJA TRKA":["NEW YEAR’S RACE","NEUJAHRSLAUF"],
    "PRODUŽENI PERIOD":["EXTENDED PERIOD","VERLÄNGERTER ZEITRAUM"],
    "Imamo li nešto":["Is there something","Gibt es etwas"],
    "za dogovoriti?":["we should discuss?","zu besprechen?"],
    "Pošalji pitanje, prijedlog ili poruku organizatoru. Odgovorit ćemo ti na e-mail adresu koju ostaviš u obrascu.":["Send the organiser a question, suggestion or message. We will reply to the email address you provide in the form.","Sende dem Veranstalter eine Frage, einen Vorschlag oder eine Nachricht. Wir antworten an die E-Mail-Adresse, die du im Formular angibst."],
    "DIREKTNI KONTAKT":["DIRECT CONTACT","DIREKTER KONTAKT"],
    "◇ Tvoji podaci koriste se samo za odgovor na upit.":["◇ Your data is used only to respond to your enquiry.","◇ Deine Daten werden ausschließlich zur Beantwortung deiner Anfrage verwendet."],
    "POŠALJI PORUKU":["SEND MESSAGE","NACHRICHT SENDEN"],
    "IME I PREZIME":["FULL NAME","VOR- UND NACHNAME"],
    "Kako se zoveš?":["What is your name?","Wie heißt du?"],
    "TEMA PORUKE":["MESSAGE SUBJECT","BETREFF"],
    "O čemu želiš razgovarati?":["What would you like to discuss?","Worüber möchtest du sprechen?"],
    "PORUKA":["MESSAGE","NACHRICHT"],
    "Napiši svoju poruku...":["Write your message...","Schreibe deine Nachricht..."],
    "i saglasan/na sam da se podaci koriste radi odgovora na moj upit.":["and agree to the use of my data to respond to my enquiry.","und stimme der Verwendung meiner Daten zur Beantwortung meiner Anfrage zu."],
    "Obrazac šalje poruku na e-mail organizatora.":["The form sends your message to the organiser’s email address.","Das Formular sendet deine Nachricht an die E-Mail-Adresse des Veranstalters."],
    "Prijave su otvorene. Popuni sva obavezna polja.":["Registration is open. Complete all required fields.","Die Anmeldung ist geöffnet. Fülle alle Pflichtfelder aus."],
    "Prijave još nisu aktivirane. Podaci se ne prikupljaju.":["Registration is not yet enabled. No data is being collected.","Die Anmeldung ist noch nicht freigeschaltet. Es werden keine Daten erhoben."],
    "Obrađujemo prijavu…":["Processing your registration…","Deine Anmeldung wird verarbeitet…"],
    "Sistem nije vratio potvrdu prijave. Obrati se organizatoru.":["The system did not return a registration confirmation. Contact the organiser.","Das System hat keine Anmeldebestätigung zurückgegeben. Wende dich an den Veranstalter."],
    "Prijava je zaprimljena":["Registration received","Anmeldung eingegangen"],
    "Tvoj jedinstveni kod: ":["Your unique code: ","Dein persönlicher Code: "],
    "Pristupni token: ":["Access token: ","Zugangstoken: "],
    "Sačuvaj kod i token na sigurnom mjestu. Token se prikazuje samo jednom i organizator ga ne može ponovo prikazati.":["Keep your code and token in a safe place. The token is shown only once and the organiser cannot display it again.","Bewahre deinen Code und Token sicher auf. Der Token wird nur einmal angezeigt und kann vom Veranstalter nicht erneut angezeigt werden."],
    "Kopiraj kod i token":["Copy code and token","Code und Token kopieren"],
    "Kopirano":["Copied","Kopiert"],
    "Prijavu trenutno nije moguće obraditi. Pokušaj ponovo.":["Your registration could not be processed. Please try again.","Deine Anmeldung konnte nicht verarbeitet werden. Bitte versuche es erneut."],
    "Unesi podatke aktivnosti i priloži dokaz. Prijava mora biti prethodno odobrena.":["Enter your activity details and attach evidence. Your registration must already be approved.","Gib deine Aktivitätsdaten ein und füge einen Nachweis bei. Deine Anmeldung muss zuvor genehmigt worden sein."],
    "Odaberi fajl veličine do 10 MB.":["Choose a file up to 10 MB in size.","Wähle eine Datei mit einer Größe von höchstens 10 MB."],
    "Sigurno šaljemo aktivnost i dokaz…":["Securely submitting your activity and evidence…","Deine Aktivität und dein Nachweis werden sicher übermittelt…"],
    "Aktivnost nije poslata.":["The activity was not submitted.","Die Aktivität wurde nicht übermittelt."],
    "Aktivnost je dostavljena na pregled.":["Your activity has been submitted for review.","Deine Aktivität wurde zur Prüfung eingereicht."],
    "Uspješno poslano.":["Submitted successfully.","Erfolgreich übermittelt."],
    "Slanje nije uspjelo. Pokušaj ponovo.":["Submission failed. Please try again.","Die Übermittlung ist fehlgeschlagen. Bitte versuche es erneut."],
    "Provjeravamo podatke…":["Checking your details…","Deine Angaben werden überprüft…"],
    "Podaci nisu pronađeni. Provjeri kod i token.":["No matching details were found. Check your code and token.","Es wurden keine passenden Angaben gefunden. Überprüfe deinen Code und Token."],
    "Status učesnika: ":["Participant status: ","Teilnahmestatus: "],
    "STATUS PRIJAVE":["REGISTRATION STATUS","ANMELDESTATUS"],
    "ODOBRENE AKTIVNOSTI":["APPROVED ACTIVITIES","GENEHMIGTE AKTIVITÄTEN"],
    "AKTIVNOSTI NA ČEKANJU":["PENDING ACTIVITIES","AUSSTEHENDE AKTIVITÄTEN"],
    "ODOBRENI KILOMETRI":["APPROVED KILOMETRES","GENEHMIGTE KILOMETER"],
    "Prikazani su samo podaci povezani s unesenim kodom i tokenom. Ako status nije ispravan ili imaš pitanje, kontaktiraj organizatora.":["Only information associated with the entered code and token is shown. If the status is incorrect or you have a question, contact the organiser.","Es werden nur Informationen angezeigt, die mit dem eingegebenen Code und Token verknüpft sind. Wenn der Status nicht stimmt oder du eine Frage hast, kontaktiere den Veranstalter."],
    "Podaci su uspješno učitani.":["Details loaded successfully.","Angaben erfolgreich geladen."],
    "Provjera trenutno nije moguća. Pokušaj ponovo.":["Verification is currently unavailable. Please try again.","Die Überprüfung ist derzeit nicht möglich. Bitte versuche es erneut."],
    "Nije dostupno":["Not available","Nicht verfügbar"],
    "Na čekanju":["Pending","Ausstehend"],
    "Odobrena":["Approved","Genehmigt"],
    "Odbijena":["Rejected","Abgelehnt"],
    "JEDINSTVENI KOD / BIB *":["UNIQUE CODE / BIB *","EINDEUTIGER CODE / BIB *"],
    "VNT27-000001 ili samo BIB broj":["VNT27-000001 or BIB number only","VNT27-000001 oder nur die BIB-Nummer"],
    "Možeš unijeti jedinstveni kod ili samo broj sa startnog BIB-a.":["Enter your unique code or just the number on your race bib.","Gib deinen eindeutigen Code oder nur die Startnummer auf deiner BIB ein."],
    "Prikaži":["Show","Anzeigen"],
    "Sakrij":["Hide","Ausblenden"],
    "Prikaži pristupni token":["Show access token","Zugangstoken anzeigen"],
    "Sakrij pristupni token":["Hide access token","Zugangstoken ausblenden"],
    "Aktivna":["Active","Aktiv"],
    "Završena":["Completed","Abgeschlossen"],
    "Zbirna statistika trenutno nije dostupna.":["Summary statistics are currently unavailable.","Die Gesamtstatistik ist derzeit nicht verfügbar."],
  });
  
  Object.assign(translations, {
    "NOVOGODIŠNJE ODBROJAVANJE":["NEW YEAR COUNTDOWN","NEUJAHRS-COUNTDOWN"],
    "Još malo do":["Just a little longer until","Nur noch ein wenig bis zum"],
    "starta.":["the start.","Start."],
    "Prijave se otvaraju 1. decembra 2026.":["Registration opens on 1 December 2026.","Die Anmeldung beginnt am 1. Dezember 2026."]
  });


  Object.assign(translations, {
    "TVOJ IZAZOV · TVOJ TEMPO":["YOUR CHALLENGE · YOUR PACE","DEINE HERAUSFORDERUNG · DEIN TEMPO"],
    "JEDAN CILJ":["ONE GOAL","EIN ZIEL"],
    "MNOGO NAČINA":["MANY WAYS","VIELE WEGE"],
    "Svaki kilometar se računa.":["Every kilometre counts.","Jeder Kilometer zählt."],
    "Izaberi aktivnost koja ti odgovara i ostvari cilj vlastitim tempom.":["Choose an activity that suits you and reach the goal at your own pace.","Wähle eine Aktivität, die zu dir passt, und erreiche das Ziel in deinem eigenen Tempo."],
    "Prihvaćene aktivnosti":["Accepted activities","Zugelassene Aktivitäten"],
    "Trčanje":["Running","Laufen"],
    "Hodanje":["Walking","Gehen"],
    "Trail":["Trail running","Trailrunning"],
    "Ferata":["Via ferrata","Klettersteig"],
    "Biciklizam":["Cycling","Radfahren"],
    "Plivanje":["Swimming","Schwimmen"],
    "ukupno, kroz jednu ili više aktivnosti":["in total, across one or more activities","insgesamt, mit einer oder mehreren Aktivitäten"],
    "učestvuj iz bilo koje države":["take part from any country","nimm aus jedem Land teil"],
    "dostavi vjerodostojnu evidenciju aktivnosti":["submit credible activity evidence","reiche einen glaubwürdigen Aktivitätsnachweis ein"],
    "BILO GDJE":["ANYWHERE","ÜBERALL"],
    "DOKAZ":["PROOF","NACHWEIS"],
    "Pogledaj pravila izazova":["View the challenge rules","Sieh dir die Regeln der Herausforderung an"],
    "Prevuci za više":["Swipe for more","Wische für mehr"]
  });

  const langNames = {bs:"Bosanski",en:"English",de:"Deutsch"};

  Object.assign(translations,{"Jedan pokret.":["One movement.","Eine Bewegung."],"Hiljade priča.":["Thousands of stories.","Tausende Geschichten."],"ZAJEDNO SMO JAČI":["STRONGER TOGETHER","GEMEINSAM SIND WIR STÄRKER"],"Svaki potvrđeni učesnik i svaki pređeni kilometar dio su zajedničke novogodišnje priče.":["Every confirmed participant and every kilometre completed is part of our shared New Year’s story.","Jede bestätigte Teilnahme und jeder zurückgelegte Kilometer ist Teil unserer gemeinsamen Neujahrsgeschichte."],"POTVRĐENI UČESNICI":["CONFIRMED PARTICIPANTS","BESTÄTIGTE TEILNEHMENDE"],"ljudi na istoj stazi":["people on the same route","Menschen auf derselben Strecke"],"ZAJEDNIČKI KILOMETRI":["TOTAL DISTANCE","GEMEINSAME KILOMETER"],"kilometara koje smo zajedno ostvarili":["kilometres completed together","gemeinsam zurückgelegte Kilometer"],"Statistika se ažurira nakon provjere prijava i rezultata.":["Statistics are updated after registrations and results are verified.","Die Statistik wird nach Prüfung der Anmeldungen und Ergebnisse aktualisiert."],"Pridruži se zajednici":["Join the community","Werde Teil der Gemeinschaft"],"Posljednje ažuriranje:":["Last updated:","Zuletzt aktualisiert:"],"Statistika trenutno nije dostupna. Pokušaj ponovo kasnije.":["Statistics are currently unavailable. Please try again later.","Die Statistik ist derzeit nicht verfügbar. Bitte versuche es später erneut."],"Imamo li nešto":["Do you have something","Hast du etwas"],"za dogovoriti?":["to discuss?","zu besprechen?"],"Pošalji pitanje, prijedlog ili poruku organizatoru. Odgovorit ćemo ti na e-mail adresu koju ostaviš u obrascu.":["Send a question, suggestion or message to the organiser. We will reply to the email address you provide.","Sende eine Frage, einen Vorschlag oder eine Nachricht an den Veranstalter. Wir antworten an die E-Mail-Adresse, die du im Formular angibst."],"DIREKTNI KONTAKT":["DIRECT CONTACT","DIREKTKONTAKT"],"Tvoji podaci koriste se samo za odgovor na upit.":["Your details are used only to respond to your enquiry.","Deine Angaben werden ausschließlich zur Beantwortung deiner Anfrage verwendet."],"POŠALJI PORUKU":["SEND A MESSAGE","NACHRICHT SENDEN"],"IME I PREZIME":["FULL NAME","VOR- UND NACHNAME"],"Kako se zoveš?":["Your name","Wie heißt du?"],"E-MAIL ADRESA":["EMAIL ADDRESS","E-MAIL-ADRESSE"],"TEMA PORUKE":["SUBJECT","BETREFF"],"O čemu želiš razgovarati?":["What would you like to discuss?","Worum geht es?"],"PORUKA":["MESSAGE","NACHRICHT"],"Napiši svoju poruku...":["Write your message...","Schreibe deine Nachricht..."],"Pročitao/la sam":["I have read the","Ich habe die"],"politiku privatnosti":["privacy policy","Datenschutzerklärung"],"i saglasan/na sam da se podaci koriste radi odgovora na moj upit.":["and agree that my details may be used to respond to my enquiry.","gelesen und stimme zu, dass meine Angaben zur Beantwortung meiner Anfrage verwendet werden."],"Obrazac šalje poruku na e-mail organizatora.":["The form sends your message to the organiser’s email.","Das Formular sendet deine Nachricht an die E-Mail-Adresse des Veranstalters."],"Slanje poruke...":["Sending your message...","Nachricht wird gesendet..."],"Poruka je poslana. Hvala na javljanju!":["Your message has been sent. Thank you for getting in touch!","Deine Nachricht wurde gesendet. Vielen Dank für deine Nachricht!"],"Poruku nije bilo moguće poslati. Pokušaj ponovo ili piši direktno na detrix233@gmail.com.":["Your message could not be sent. Please try again or email detrix233@gmail.com directly.","Deine Nachricht konnte nicht gesendet werden. Bitte versuche es erneut oder schreibe direkt an detrix233@gmail.com."],"Statistika zajednice":["Community statistics","Gemeinschaftsstatistik"]});
  Object.assign(translations, {
    "Planirani početak prijava je 1. decembra 2026. Obrazac će biti aktiviran posebnom objavom organizatora.":["Registration is planned to begin on 1 December 2026. The form will be enabled in a separate announcement by the organiser.","Der Anmeldestart ist für den 1. Dezember 2026 geplant. Das Formular wird mit einer gesonderten Mitteilung des Veranstalters freigeschaltet."],
    "Kako pripremiti dokaz aktivnosti?":["How to prepare activity evidence","Wie bereitest du deinen Aktivitätsnachweis vor?"],
    "Pripremi čitljiv snimak ekrana iz aplikacije ili uređaja koji prati tvoju aktivnost.":["Prepare a clear screenshot from the app or device used to track your activity.","Bereite einen gut lesbaren Screenshot aus der App oder dem Gerät vor, mit dem du deine Aktivität aufgezeichnet hast."],
    "Datum i udaljenost":["Date and distance","Datum und Distanz"],
    "Na dokazu moraju biti jasno vidljivi datum aktivnosti i ostvarena kilometraža. Prikaz rute je koristan kada je dostupan.":["The activity date and completed distance must be clearly visible. A route map is helpful when available.","Das Aktivitätsdatum und die zurückgelegte Distanz müssen klar erkennbar sein. Eine Streckenkarte ist hilfreich, sofern verfügbar."],
    "Jedna aktivnost po prijavi":["One activity per submission","Eine Aktivität pro Einreichung"],
    "Svaku aktivnost prijavi zasebno. Kilometri iz više prihvaćenih aktivnosti sabiraju se do ukupno najmanje 4 km.":["Submit each activity separately. Distances from multiple accepted activities add up towards the 4 km minimum.","Reiche jede Aktivität einzeln ein. Die Distanzen mehrerer akzeptierter Aktivitäten werden bis zum Mindestwert von 4 km addiert."],
    "Dozvoljeni formati":["Accepted formats","Zulässige Formate"],
    "JPG, PNG, WEBP ili PDF. Maksimalna veličina pojedinačnog fajla je 10 MB.":["JPG, PNG, WEBP or PDF. Maximum file size per upload is 10 MB.","JPG, PNG, WEBP oder PDF. Die maximale Dateigröße pro Upload beträgt 10 MB."],
    "Unesi udaljenost ove pojedinačne aktivnosti. Možeš poslati više aktivnosti i sabrati ih do ukupno najmanje 4 km.":["Enter the distance for this individual activity. You can submit multiple activities and add them up to at least 4 km.","Gib die Distanz dieser einzelnen Aktivität ein. Du kannst mehrere Aktivitäten einreichen und sie auf insgesamt mindestens 4 km addieren."],
    "Ukupni poredak · Trail":["Overall ranking · Trail","Gesamtwertung · Trail"],
    "ZAŠTO SAM POKRENUO OVAJ IZAZOV":["WHY I STARTED THIS CHALLENGE","WARUM ICH DIESE HERAUSFORDERUNG INS LEBEN GERUFEN HABE"],
    "Trčanje sam zavolio zbog osjećaja slobode i zadovoljstva koje donosi kretanje. Ovom trkom želim posebno mladima poslati jednostavnu poruku: vrijedi dio vremena pred ekranima zamijeniti boravkom na otvorenom, kretanjem i druženjem.":["I grew to love running for the sense of freedom and fulfilment that movement brings. Through this race, I want to send a simple message, especially to young people: it is worth replacing some screen time with being outdoors, moving and spending time together.","Ich habe das Laufen wegen des Gefühls von Freiheit und der Freude an Bewegung schätzen gelernt. Mit diesem Lauf möchte ich besonders jungen Menschen eine einfache Botschaft vermitteln: Es lohnt sich, einen Teil der Bildschirmzeit durch Zeit im Freien, Bewegung und gemeinsames Erleben zu ersetzen."],
    "Virtualnu novogodišnju trku pokrećem iz Tuzle kako bih taj poziv učinio dostupnim svima — bez obzira na iskustvo, tempo ili mjesto iz kojeg učestvuju. Dovoljno je odabrati aktivnost, napraviti prvi korak i biti dio zajedničke priče.":["I am launching the virtual New Year’s race from Tuzla to make that invitation accessible to everyone, regardless of experience, pace or location. Choose an activity, take the first step and become part of a shared story.","Ich starte den virtuellen Neujahrslauf von Tuzla aus, um diese Einladung allen zugänglich zu machen – unabhängig von Erfahrung, Tempo oder Wohnort. Wähle eine Aktivität, mach den ersten Schritt und werde Teil einer gemeinsamen Geschichte."],
    "Ostvari najmanje 4 km":["Complete at least 4 km","Erreiche mindestens 4 km"],
    "Pošalji dokaz aktivnosti":["Submit activity evidence","Reiche deinen Aktivitätsnachweis ein"],
    "Preuzmi digitalno priznanje":["Receive your digital award","Erhalte deine digitale Auszeichnung"],
    "Priznanja se dostavljaju u digitalnom obliku nakon provjere aktivnosti. Fizička medalja i štampana diploma nisu uključene.":["Awards are delivered digitally after activity verification. A physical medal and printed certificate are not included.","Die Auszeichnungen werden nach Prüfung der Aktivitäten digital bereitgestellt. Eine physische Medaille und eine gedruckte Urkunde sind nicht enthalten."]
  });

  Object.assign(translations, {
    "PRIJE SLANJA REZULTATA":["BEFORE SUBMITTING RESULTS","VOR DEM EINREICHEN DER ERGEBNISSE"],
    "Obrazac će biti omogućen posebnom objavom organizatora.":["The form will be enabled in a separate announcement by the organiser.","Das Formular wird mit einer gesonderten Mitteilung des Veranstalters freigeschaltet."],
    "13. mjesto":["13th place","13. Platz"],
    "Rekreativni trkač iz Tuzle i član ARK Gračanica. Kroz cestovne i trail trke gradi vlastito iskustvo, a sport vidi kao priliku za upornost, nova poznanstva i aktivniji život.":["A recreational runner from Tuzla and member of ARK Gračanica. Through road and trail races, he continues to build experience and sees sport as a way to develop perseverance, make connections and lead a more active life.","Ein Freizeitläufer aus Tuzla und Mitglied von ARK Gračanica. Bei Straßen- und Trailläufen sammelt er Erfahrungen und sieht Sport als Möglichkeit, Ausdauer zu entwickeln, neue Menschen kennenzulernen und aktiver zu leben."],
    "Na Gračanica Trailu prešao je 22,5 kilometara za 3:23:17 i završio na 13. mjestu u ukupnom poretku. Iza njega je i maratonski izazov iz 2025. godine, dok je na Tuzlanskom maratonu 2026. završio polumaraton od 21,095 km za 2:14:59. Svaki nastup donio je novo iskustvo — ali i podsjetnik da trčanje nije samo rezultat na satu, nego i podrška, disciplina i ljudi koje upoznajemo na putu.":["At the Gračanica Trail, he covered 22.5 kilometres in 3:23:17 and finished 13th overall. He also completed a marathon-distance challenge in 2025, then ran the 21.095 km half marathon at the 2026 Tuzla Marathon in 2:14:59. Each event brought new experience and reinforced that running is about more than the time on a watch: it is also about support, discipline and the people we meet along the way.","Beim Gračanica Trail legte er 22,5 Kilometer in 3:23:17 Stunden zurück und belegte den 13. Gesamtrang. 2025 absolvierte er außerdem eine Marathon-Herausforderung; beim Tuzla-Marathon 2026 lief er den Halbmarathon über 21,095 km in 2:14:59. Jeder Wettkampf brachte neue Erfahrungen und zeigte erneut, dass Laufen mehr ist als die Zeit auf der Uhr: Es geht auch um Unterstützung, Disziplin und die Menschen, denen wir unterwegs begegnen."]
  });

  Object.assign(translations, {
    "Sistem za sigurnu dostavu dokaza je pripremljen. Obrazac će biti omogućen posebnom objavom organizatora.":["The secure activity-evidence submission system is prepared. The form will be enabled in a separate announcement by the organiser.","Das sichere System zur Einreichung von Aktivitätsnachweisen ist vorbereitet. Das Formular wird mit einer gesonderten Mitteilung des Veranstalters freigeschaltet."]
  });
  Object.assign(translations, {
    "Snijeg: uključen":["Snow: on","Schnee: an"],
    "Snijeg: isključen":["Snow: off","Schnee: aus"],
    "JEDNOSTAVNO ZA SVE · 4 KORAKA":["SIMPLE FOR EVERYONE · 4 STEPS","EINFACH FÜR ALLE · 4 SCHRITTE"],
    "Četiri jednostavna koraka dijele te od završetka novogodišnjeg izazova. Bez obzira gdje se nalaziš, cijeli izazov završavaš na svojoj stazi.":["Four simple steps take you through the New Year challenge. Wherever you are, you complete the challenge on your own route.","Vier einfache Schritte führen dich durch die Neujahrs-Challenge. Egal, wo du bist – du absolvierst sie auf deiner eigenen Strecke."],
    "Jedan cilj. Tvoj tempo. Tvoja staza.":["One goal. Your pace. Your route.","Ein Ziel. Dein Tempo. Deine Strecke."],
    "Nema zajedničkog starta ni obavezne lokacije — važno je da ispuniš uslove i pošalješ dokaz u predviđenom roku.":["There is no shared start or required location — simply meet the requirements and submit your proof by the deadline.","Es gibt keinen gemeinsamen Start und keinen vorgeschriebenen Ort – erfülle einfach die Bedingungen und reiche deinen Nachweis fristgerecht ein."],
    "Upoznaj pravila":["Explore the rules","Lerne die Regeln kennen"]
  });

  Object.assign(translations, {"OD DOKAZA DO PRIZNANJA":["FROM PROOF TO RECOGNITION","VOM NACHWEIS ZUR AUSZEICHNUNG"],"Šta se dešava nakon slanja aktivnosti?":["What happens after you submit an activity?","Was passiert nach dem Einreichen einer Aktivität?"],"Svaki rezultat prolazi kroz pregled kako bi evidencija bila jasna i jednaka za sve učesnike.":["Every result is reviewed to keep the records clear and fair for all participants.","Jedes Ergebnis wird geprüft, damit die Erfassung für alle Teilnehmenden transparent und fair bleibt."],"Pošalješ aktivnost":["Submit your activity","Aktivität einreichen"],"Uneseš vrstu aktivnosti, datum i udaljenost te priložiš čitljiv dokaz.":["Enter the activity type, date and distance, then attach readable evidence.","Gib Aktivitätstyp, Datum und Distanz ein und füge einen gut lesbaren Nachweis hinzu."],"Organizator pregleda dokaz":["The organiser reviews the evidence","Der Veranstalter prüft den Nachweis"],"Provjeravaju se podaci i usklađenost aktivnosti s pravilima i rokovima.":["The details are checked against the event rules and deadlines.","Die Angaben werden anhand der Veranstaltungsregeln und Fristen geprüft."],"Dobiješ status":["Your status is updated","Dein Status wird aktualisiert"],"Nakon pregleda aktivnost se označava kao odobrena ili odbijena. Status možeš provjeriti na ovoj stranici.":["After review, the activity is marked as approved or rejected. You can check its status on this page.","Nach der Prüfung wird die Aktivität als genehmigt oder abgelehnt markiert. Du kannst den Status auf dieser Seite prüfen."],"Skupljaš kilometre":["Your kilometres add up","Deine Kilometer summieren sich"],"Odobrene udaljenosti se sabiraju. Nakon najmanje 4 km u važećem roku ispunjavaš uslov za digitalno priznanje.":["Approved distances are added together. Once you reach at least 4 km within your applicable period, you meet the requirement for a digital award.","Genehmigte Distanzen werden addiert. Sobald du innerhalb deines gültigen Zeitraums mindestens 4 km erreichst, erfüllst du die Voraussetzung für eine digitale Auszeichnung."],"Pregled se obavlja prema pravilima događaja. Slanje aktivnosti samo po sebi ne znači da je rezultat već odobren.":["Reviews follow the event rules. Submitting an activity does not mean it has already been approved.","Die Prüfung erfolgt nach den Veranstaltungsregeln. Das Einreichen einer Aktivität bedeutet nicht, dass sie bereits genehmigt wurde."],"MALI VODIČ":["QUICK GUIDE","KURZLEITFADEN"],"Šta znače statusi prijave?":["What do the registration statuses mean?","Was bedeuten die Anmeldestatus?"],"Ovdje se prikazuje status tvoje registracije. Napredak aktivnosti i kilometri prikazani su odvojeno u rezultatu provjere.":["This shows your registration status. Activity progress and kilometres are displayed separately in the status check result.","Hier wird dein Anmeldestatus angezeigt. Der Aktivitätsfortschritt und die Kilometer werden separat im Prüfergebnis angezeigt."],"Na čekanju":["Pending","Ausstehend"],"Prijava je zaprimljena i čeka pregled organizatora.":["Your registration has been received and is awaiting organiser review.","Deine Anmeldung ist eingegangen und wartet auf die Prüfung durch den Veranstalter."],"Odobrena":["Approved","Genehmigt"],"Prijava je prihvaćena i možeš učestvovati prema dodijeljenom roku.":["Your registration has been accepted. You can participate within the assigned deadline.","Deine Anmeldung wurde angenommen. Du kannst innerhalb der für dich geltenden Frist teilnehmen."],"Odbijena":["Rejected","Abgelehnt"],"Prijava nije prihvaćena. Ako smatraš da je došlo do greške, obrati se organizatoru.":["Your registration was not accepted. Contact the organiser if you believe this was an error.","Deine Anmeldung wurde nicht angenommen. Wende dich an den Veranstalter, wenn du einen Fehler vermutest."],"Aktivna":["Active","Aktiv"],"Učešće je u toku i možeš evidentirati aktivnosti u važećem periodu.":["Your participation is underway and you can record activities during your applicable period.","Deine Teilnahme läuft und du kannst Aktivitäten innerhalb deines gültigen Zeitraums einreichen."],"Završena":["Completed","Abgeschlossen"],"Uslov od najmanje 4 km je ispunjen kroz odobrene aktivnosti.":["The minimum 4 km requirement has been met through approved activities.","Die Mindestanforderung von 4 km wurde durch genehmigte Aktivitäten erfüllt."],"Status registracije nije isto što i status pojedinačne aktivnosti. Svaka poslata aktivnost zasebno čeka pregled, a kilometri se računaju tek nakon odobrenja.":["Your registration status is separate from the status of each activity. Every submitted activity is reviewed individually, and kilometres count only after approval.","Dein Anmeldestatus ist nicht mit dem Status einzelner Aktivitäten gleichzusetzen. Jede eingereichte Aktivität wird einzeln geprüft; Kilometer zählen erst nach der Genehmigung."],"Moram li koristiti sportski sat ili određenu aplikaciju?":["Do I need a sports watch or a specific app?","Brauche ich eine Sportuhr oder eine bestimmte App?"],"Ne. Možeš koristiti aplikaciju ili uređaj koji vjerodostojno bilježi aktivnost. Važno je da dokaz jasno prikazuje datum i ostvarenu udaljenost.":["No. You can use an app or device that reliably records your activity. The evidence must clearly show the date and distance.","Nein. Du kannst eine App oder ein Gerät verwenden, das deine Aktivität zuverlässig aufzeichnet. Der Nachweis muss Datum und Distanz klar anzeigen."],"Šta ako ne mogu poslati dokaz ili je fajl prevelik?":["What if I cannot upload my evidence or the file is too large?","Was, wenn ich meinen Nachweis nicht hochladen kann oder die Datei zu groß ist?"],"Provjeri da je fajl u JPG, PNG, WEBP ili PDF formatu i da ne prelazi 10 MB. Ako problem ostane, javi se organizatoru putem kontakt-forme i opiši poteškoću.":["Make sure the file is JPG, PNG, WEBP or PDF and no larger than 10 MB. If the problem continues, contact the organiser using the contact form and describe the issue.","Stelle sicher, dass die Datei im Format JPG, PNG, WEBP oder PDF vorliegt und höchstens 10 MB groß ist. Wenn das Problem weiterhin besteht, kontaktiere den Veranstalter über das Kontaktformular."],"Šta ako sam pogrešno unio/la udaljenost ili datum?":["What if I entered the wrong distance or date?","Was, wenn ich eine falsche Distanz oder ein falsches Datum eingegeben habe?"],"Nemoj slati netačne podatke. Ako si već poslao/la aktivnost, obrati se organizatoru i navedi jedinstveni kod učesnika te šta treba ispraviti. Ne šalji pristupni token u poruci.":["Do not submit incorrect details. If you have already submitted the activity, contact the organiser with your participant code and explain what needs correcting. Do not send your access token in a message.","Reiche keine falschen Angaben ein. Wenn du die Aktivität bereits eingereicht hast, kontaktiere den Veranstalter mit deinem Teilnahmecode und beschreibe die notwendige Korrektur. Sende deinen Zugangstoken nicht in einer Nachricht."],"Gdje mogu pronaći svoj kod i pristupni token?":["Where can I find my code and access token?","Wo finde ich meinen Code und Zugangstoken?"],"Sačuvaj podatke prikazane nakon registracije. Potrebni su za privatnu provjeru statusa i slanje aktivnosti. Pristupni token nemoj dijeliti s drugim osobama.":["Keep the details shown after registration. They are required to check your status privately and submit activities. Do not share your access token.","Bewahre die nach der Anmeldung angezeigten Daten auf. Du benötigst sie zur privaten Statusabfrage und zum Einreichen von Aktivitäten. Teile deinen Zugangstoken nicht mit anderen."]});

  Object.assign(translations, {
    "Obavještenja":["Updates","Mitteilungen"],
    "VAŽNE INFORMACIJE":["IMPORTANT INFORMATION","WICHTIGE INFORMATIONEN"],
    "Novosti i obavještenja.":["News and updates.","Neuigkeiten und Mitteilungen."],
    "Najvažniji datumi i informacije za prvo izdanje virtualne novogodišnje trke.":["Key dates and information for the first edition of the virtual New Year’s race.","Die wichtigsten Termine und Informationen zur ersten Ausgabe des virtuellen Neujahrslaufs."],
    "28.11.2026. · PRIPREMA":["28 NOV 2026 · PREPARATION","28.11.2026. · VORBEREITUNG"],
    "Prvo izdanje stiže iz Tuzle":["The first edition comes from Tuzla","Die erste Ausgabe kommt aus Tuzla"],
    "Pripreme za virtualnu novogodišnju trku su u završnoj fazi. Učešće je besplatno, a izazov je otvoren za učesnike iz svih država.":["Preparations for the virtual New Year’s race are in their final stage. Participation is free and the challenge is open to participants from all countries.","Die Vorbereitungen für den virtuellen Neujahrslauf befinden sich in der Abschlussphase. Die Teilnahme ist kostenlos und die Challenge steht Teilnehmenden aus allen Ländern offen."],
    "01.12.2026. · PRIJAVE":["1 DEC 2026 · REGISTRATION","01.12.2026. · ANMELDUNG"],
    "Otvaranje registracija":["Registration opens","Anmeldestart"],
    "Prijave su planirane od 1. decembra 2026. do 15. januara 2027. Obrazac će biti aktiviran posebnom objavom organizatora.":["Registration is scheduled from 1 December 2026 to 15 January 2027. The form will be enabled in a separate announcement by the organiser.","Die Anmeldung ist vom 1. Dezember 2026 bis zum 15. Januar 2027 geplant. Das Formular wird durch eine gesonderte Mitteilung des Veranstalters freigeschaltet."],
    "15.12.2026. · POČETAK":["15 DEC 2026 · START","15.12.2026. · START"],
    "Počinje glavni period aktivnosti":["The main activity period begins","Der Hauptaktivitätszeitraum beginnt"],
    "Učesnici prijavljeni najkasnije 3. januara mogu ostvariti najmanje 4 km u periodu od 15. decembra do 3. januara.":["Participants registered by 3 January can complete at least 4 km between 15 December and 3 January.","Teilnehmende, die sich spätestens am 3. Januar anmelden, können mindestens 4 km im Zeitraum vom 15. Dezember bis 3. Januar absolvieren."],
    "Sve promjene rokova ili važne organizacijske informacije bit će objavljene na ovom mjestu.":["Any deadline changes or important organisational information will be posted here.","Änderungen von Fristen oder wichtige organisatorische Informationen werden hier veröffentlicht."],
    "LJUDI IZA KILOMETARA":["THE PEOPLE BEHIND THE KILOMETRES","DIE MENSCHEN HINTER DEN KILOMETERN"],
    "Svaki učesnik ima svoju priču.":["Every participant has a story.","Jede teilnehmende Person hat ihre eigene Geschichte."],
    "Virtualna trka okuplja ljude različitih iskustava, mjesta i razloga za kretanje. Nakon početka izazova, ovdje ćemo predstavljati priče i iskustva učesnika — isključivo uz njihovu prethodnu saglasnost.":["The virtual race brings together people with different experiences, from different places and with different reasons to get moving. After the challenge begins, we will share participants’ stories and experiences here — only with their prior consent.","Der virtuelle Lauf bringt Menschen mit unterschiedlichen Erfahrungen, aus verschiedenen Orten und mit unterschiedlichen Beweggründen zusammen. Nach Beginn der Challenge stellen wir hier Geschichten und Erfahrungen der Teilnehmenden vor – ausschließlich mit ihrer vorherigen Zustimmung."],
    "Podijeli prijedlog ili pitanje":["Share a suggestion or question","Teile einen Vorschlag oder eine Frage"],
    "Priče stižu nakon starta.":["Stories will follow after the start.","Die Geschichten folgen nach dem Start."],
    "Prve priče objavit ćemo kada učesnici krenu na svoje staze i kada dobijemo njihovu saglasnost za objavu.":["We will publish the first stories once participants begin their activities and give permission for publication.","Die ersten Geschichten veröffentlichen wir, sobald die Teilnehmenden ihre Aktivitäten beginnen und ihre Zustimmung zur Veröffentlichung erteilen."],
    "KRATKA KONTROLNA LISTA":["QUICK CHECKLIST","KURZE CHECKLISTE"],
    "Prije nego napraviš prvi korak.":["Before you take your first step.","Bevor du deinen ersten Schritt machst."],
    "Prođi kroz ove stavke kako bi znao/la šta treba pripremiti i koji rok važi za tebe.":["Use this checklist to see what to prepare and which deadline applies to you.","Nutze diese Checkliste, um zu sehen, was du vorbereiten musst und welche Frist für dich gilt."],
    "Prvo se registruj":["Register first","Melde dich zuerst an"],
    "Sačekaj potvrdu prijave i sačuvaj svoj jedinstveni kod i pristupni token.":["Wait for registration confirmation and keep your unique code and access token safe.","Warte auf die Anmeldebestätigung und bewahre deinen persönlichen Code und Zugangstoken sicher auf."],
    "Informacije o prijavi →":["Registration information →","Informationen zur Anmeldung →"],
    "Provjeri svoj rok":["Check your deadline","Prüfe deine Frist"],
    "Datum prijave određuje period u kojem trebaš ostvariti i poslati najmanje 4 km.":["Your registration date determines the period in which you must complete and submit at least 4 km.","Dein Anmeldedatum bestimmt den Zeitraum, in dem du mindestens 4 km absolvieren und einreichen musst."],
    "Pogledaj rokove →":["View deadlines →","Fristen ansehen →"],
    "Odaberi aktivnost":["Choose an activity","Wähle eine Aktivität"],
    "Trčanje, hodanje, planinarenje, biciklizam, plivanje i druge prihvatljive aktivnosti su dobrodošle.":["Running, walking, hiking, cycling, swimming and other accepted activities are welcome.","Laufen, Gehen, Wandern, Radfahren, Schwimmen und andere zugelassene Aktivitäten sind willkommen."],
    "Pregled aktivnosti →":["Activity options →","Aktivitäten ansehen →"],
    "Prati datum i udaljenost":["Track the date and distance","Datum und Distanz erfassen"],
    "Provjeri da se aktivnost dogodila u tvom važećem periodu i zabilježi ostvarenu udaljenost.":["Make sure the activity took place within your applicable period and record the distance completed.","Achte darauf, dass die Aktivität innerhalb deines gültigen Zeitraums stattgefunden hat, und notiere die zurückgelegte Distanz."],
    "Pročitaj pravila →":["Read the rules →","Regeln lesen →"],
    "Pripremi dokaz":["Prepare your evidence","Bereite deinen Nachweis vor"],
    "Sačuvaj čitljiv dokaz s datumom i udaljenošću. Svaku aktivnost šalješ zasebno.":["Keep readable evidence showing the date and distance. Submit each activity separately.","Bewahre einen gut lesbaren Nachweis mit Datum und Distanz auf. Reiche jede Aktivität einzeln ein."],
    "Upute za dokaz →":["Evidence instructions →","Hinweise zum Nachweis →"],
    "Skupi najmanje 4 km":["Complete at least 4 km","Erreiche mindestens 4 km"],
    "Odobrene aktivnosti se sabiraju. Kada ispuniš uslov, stičeš pravo na digitalnu medalju i diplomu.":["Approved activities are added together. Once you meet the requirement, you qualify for a digital medal and certificate.","Genehmigte Aktivitäten werden addiert. Sobald du die Anforderung erfüllst, hast du Anspruch auf eine digitale Medaille und Urkunde."],
    "Pogledaj priznanja →":["View awards →","Auszeichnungen ansehen →"],
    "PUT 1 · GLAVNI ROK":["ROUTE 1 · MAIN DEADLINE","WEG 1 · HAUPTFRIST"],
    "PUT 2 · PRODUŽENI ROK":["ROUTE 2 · EXTENDED DEADLINE","WEG 2 · VERLÄNGERTE FRIST"],
    "Novosti i obavještenja":["News and updates","Neuigkeiten und Mitteilungen"],
    "Priče učesnika":["Participant stories","Geschichten der Teilnehmenden"],
    "Pristup podacima ima organizator. Za tehničku realizaciju koriste se Supabase (baza podataka, autentifikacija i privatna pohrana dokaza) i FormSubmit (dostava poruka iz kontakt-forme na e-mail organizatora). Ovi vanjski pružaoci obrađuju podatke potrebne za pružanje svojih usluga, u skladu sa svojim pravilima privatnosti. Podaci i dokazi učesnika ne objavljuju se javno bez posebnog osnova ili saglasnosti.":["The organiser has access to the data. Supabase is used for the database, authentication and private evidence storage; FormSubmit delivers messages from the contact form to the organiser’s email. These external providers process the data needed to provide their services under their respective privacy policies. Participant data and evidence are not made public without a separate legal basis or consent.","Der Veranstalter hat Zugriff auf die Daten. Supabase wird für Datenbank, Authentifizierung und private Speicherung von Nachweisen verwendet; FormSubmit übermittelt Nachrichten aus dem Kontaktformular an die E-Mail-Adresse des Veranstalters. Diese externen Anbieter verarbeiten die für ihre Dienste erforderlichen Daten gemäß ihren jeweiligen Datenschutzbestimmungen. Teilnehmerdaten und Nachweise werden ohne gesonderte Rechtsgrundlage oder Einwilligung nicht veröffentlicht."],
    "Za pitanja i ostvarivanje prava obrati se organizatoru na":["For questions and to exercise your rights, contact the organiser at","Bei Fragen und zur Ausübung deiner Rechte wende dich an den Veranstalter unter"],
    "Prije aktiviranja registracije bit će jasno navedeni pravni osnovi za pojedine svrhe obrade i podaci koji su obavezni za učešće. Saglasnost za javnu objavu fotografija ili ličnih priča tražit će se odvojeno i nije uslov za učešće. Za sve učesnike mlađe od 18 godina potrebna je prethodna saglasnost roditelja ili zakonskog staratelja. Zakon BiH posebno uređuje saglasnost djece mlađe od 16 godina pri neposrednom nuđenju usluga informacionog društva.":["Before registration is enabled, the legal bases for each processing purpose and the data required for participation will be clearly stated. Consent to publish photographs or personal stories will be requested separately and is not a condition of participation. Prior consent from a parent or legal guardian is required for all participants under 18. Bosnia and Herzegovina law specifically regulates consent for children under 16 when information society services are offered directly to them.","Vor Freischaltung der Anmeldung werden die Rechtsgrundlagen für die jeweiligen Verarbeitungszwecke und die für die Teilnahme erforderlichen Daten klar angegeben. Die Einwilligung zur Veröffentlichung von Fotos oder persönlichen Geschichten wird gesondert eingeholt und ist keine Teilnahmebedingung. Für alle Teilnehmenden unter 18 Jahren ist die vorherige Zustimmung eines Elternteils oder gesetzlichen Vormunds erforderlich. Das Recht von Bosnien und Herzegowina regelt die Einwilligung von Kindern unter 16 Jahren bei direkt an sie gerichteten Diensten der Informationsgesellschaft besonders."],
    "Važno prije otvaranja prijava:":["Important before registration opens:","Wichtig vor Beginn der Anmeldung:"],
    "Registracija i slanje aktivnosti još nisu aktivirani. Prije prikupljanja podataka bit će objavljeni konačni pravni osnovi obrade, konkretni rokovi čuvanja i dodatne informacije o obradi kod tehničkih pružalaca usluga. Kontakt organizatora:":["Registration and activity submission are not yet enabled. Before any data is collected, the final legal bases, specific retention periods and additional information about processing by technical service providers will be published. Organiser contact:","Die Anmeldung und das Einreichen von Aktivitäten sind noch nicht freigeschaltet. Vor der Erhebung von Daten werden die endgültigen Rechtsgrundlagen, konkreten Aufbewahrungsfristen und weitere Informationen zur Verarbeitung durch technische Dienstleister veröffentlicht. Kontakt des Veranstalters:"]
,
    "Kilometri koji":["Kilometres that","Kilometer, die"],
    "nas povezuju.":["connect us.","uns verbinden."],
    "ZAJEDNIČKI REZULTAT":["OUR SHARED RESULT","UNSER GEMEINSAMES ERGEBNIS"],
    "Broj odobrenih učesnika, kilometara i zastupljenih država. Podaci se ažuriraju iz evidencije organizatora.":["Approved participants, kilometres and represented countries. Data is updated from the organiser’s records.","Anzahl der genehmigten Teilnehmenden, Kilometer und vertretenen Länder. Die Daten werden anhand der Aufzeichnungen des Veranstalters aktualisiert."],
    "ODOBRENI UČESNICI":["APPROVED PARTICIPANTS","BESTÄTIGTE TEILNEHMENDE"],
    "učesnika":["participants","Teilnehmende"],
    "UKUPNO ODOBRENIH KILOMETARA":["TOTAL APPROVED KILOMETRES","GENEHMIGTE GESAMTKILOMETER"],
    "kilometara zajedničkog izazova":["kilometres in the shared challenge","Kilometer der gemeinsamen Herausforderung"],
    "DRŽAVE U ZAJEDNICI":["COUNTRIES IN THE COMMUNITY","LÄNDER IN DER GEMEINSCHAFT"],
    "država učesnika":["countries represented","vertretene Länder"],
    "Brojevi se ažuriraju nakon provjere prijava i aktivnosti.":["Figures are updated after registrations and activities are reviewed.","Die Zahlen werden nach Prüfung der Anmeldungen und Aktivitäten aktualisiert."],
    "Podrži pokret koji":["Support a movement that","Unterstütze eine Bewegung, die"],
    "spaja svijet.":["connects the world.","die Welt verbindet."],
    "PARTNERSTVO I PODRŠKA":["PARTNERSHIPS AND SUPPORT","PARTNERSCHAFTEN UND UNTERSTÜTZUNG"],
    "Virtualna novogodišnja trka iz Tuzle otvorena je za sportske klubove, kompanije, lokalne zajednice i organizacije koje žele podržati zdravije navike i međunarodnu sportsku povezanost.":["The virtual New Year’s race from Tuzla welcomes sports clubs, companies, local communities and organisations that want to support healthier habits and international sporting connections.","Der virtuelle Neujahrslauf aus Tuzla steht Sportvereinen, Unternehmen, lokalen Gemeinschaften und Organisationen offen, die gesündere Gewohnheiten und internationale sportliche Verbindungen unterstützen möchten."],
    "Predloži partnerstvo":["Propose a partnership","Partnerschaft vorschlagen"],
    "Vidljivost":["Visibility","Sichtbarkeit"],
    "Predstavljanje partnera na zvaničnoj stranici i u odabranim objavama događaja.":["Partner recognition on the official website and in selected event posts.","Präsentation der Partner auf der offiziellen Website und in ausgewählten Veranstaltungsbeiträgen."],
    "Zajednica":["Community","Gemeinschaft"],
    "Povezivanje s učesnicima iz Tuzle, Bosne i Hercegovine i drugih država.":["Connecting with participants from Tuzla, Bosnia and Herzegovina, and other countries.","Vernetzung mit Teilnehmenden aus Tuzla, Bosnien und Herzegowina sowie anderen Ländern."],
    "Podrška sportu":["Supporting sport","Unterstützung des Sports"],
    "Doprinos dostupnoj, besplatnoj aktivnosti koja podstiče kretanje i zdravije navike.":["Contributing to an accessible, free activity that encourages movement and healthier habits.","Beitrag zu einer zugänglichen, kostenlosen Aktivität, die Bewegung und gesündere Gewohnheiten fördert."],
    "Partneri će biti predstavljeni nakon potvrde saradnje. Ovdje se ne navode nepotvrđeni sponzori.":["Partners will be presented after cooperation is confirmed. No unconfirmed sponsors are listed here.","Partner werden nach Bestätigung der Zusammenarbeit vorgestellt. Nicht bestätigte Sponsoren werden hier nicht aufgeführt."],
    "NAKON ODOBRENJA · PRIZNANJE":["AFTER APPROVAL · RECOGNITION","NACH BESTÄTIGUNG · AUSZEICHNUNG"],
    "Digitalna medalja za učesnike":["Digital medal for participants","Digitale Medaille für Teilnehmende"],
    "Nakon potvrde prijave i najmanje 4 km odobrenih aktivnosti, učesnici će moći provjeriti i preuzeti svoju digitalnu medalju.":["After registration is approved and at least 4 km of activities are approved, participants can verify and download their digital medal.","Nach Genehmigung der Anmeldung und mindestens 4 km bestätigter Aktivitäten können Teilnehmende ihre digitale Medaille überprüfen und herunterladen."],
    "Provjeri medalju →":["Check your medal →","Medaille prüfen →"],
    "Kilometri koji nas povezuju.":["Kilometres that connect us.","Kilometer, die uns verbinden."],
    "Završni rezultati":["Final results","Endergebnisse"],
    "Rezultati":["Results","Ergebnisse"],
    "Partneri":["Partners","Partner"],
    "Digitalna medalja":["Digital medal","Digitale Medaille"]
  });

  Object.assign(translations, {"Pročitao/la sam":["I have read the","Ich habe die"],"politiku privatnosti":["privacy policy","Datenschutzerklärung"],"Pročitao/la sam i prihvatam":["I have read and accept the","Ich habe die gelesen und akzeptiere die"],"pravila trke":["race rules","Wettkampfregeln"],"E-MAIL ADRESA":["EMAIL ADDRESS","E-MAIL-ADRESSE"],"Unesi svoj pristupni token":["Enter your access token","Gib deinen Zugangstoken ein"],"ili nadležnom sudu. Za pitanja i ostvarivanje prava obrati se organizatoru na":["or the competent court. For questions and to exercise your rights, contact the organiser at","oder an das zuständige Gericht. Bei Fragen und zur Ausübung deiner Rechte wende dich an den Veranstalter unter"],"Prije aktiviranja registracije bit će jasno navedeni pravni osnovi za pojedine svrhe obrade i podaci koji su obavezni za učešće. Saglasnost za javnu objavu fotografija ili ličnih priča tražit će se odvojeno i nije uslov za učešće. Za ovaj događaj saglasnost roditelja ili zakonskog staratelja obavezna je za sve učesnike mlađe od 18 godina. Zakon BiH posebno uređuje saglasnost djece mlađe od 16 godina pri neposrednom nuđenju usluga informacionog društva.":["Before registration is enabled, the legal bases for each processing purpose and the data required for participation will be clearly stated. Consent to publish photographs or personal stories will be requested separately and is not a condition of participation. For this event, prior consent from a parent or legal guardian is required for all participants under 18. Bosnia and Herzegovina law specifically regulates consent for children under 16 when information society services are offered directly to them.","Vor Freischaltung der Anmeldung werden die Rechtsgrundlagen für die jeweiligen Verarbeitungszwecke und die für die Teilnahme erforderlichen Daten klar angegeben. Die Einwilligung zur Veröffentlichung von Fotos oder persönlichen Geschichten wird gesondert eingeholt und ist keine Teilnahmebedingung. Für diese Veranstaltung ist die vorherige Zustimmung eines Elternteils oder gesetzlichen Vormunds für alle Teilnehmenden unter 18 Jahren erforderlich. Das Recht von Bosnien und Herzegowina regelt die Einwilligung von Kindern unter 16 Jahren bei direkt an sie gerichteten Diensten der Informationsgesellschaft besonders."]});
  Object.assign(translations, {"Sistem za sigurnu dostavu dokaza je pripremljen. Obrazac će biti omogućen posebnom objavom organizatora.":["The secure evidence submission system is ready. The form will be enabled through a separate announcement from the organiser.","Das sichere System zur Übermittlung von Nachweisen ist vorbereitet. Das Formular wird durch eine gesonderte Mitteilung des Veranstalters freigeschaltet."],"Upute za pripremu dokaza aktivnosti":["Instructions for preparing activity evidence","Hinweise zur Vorbereitung des Aktivitätsnachweises"],"PRIJE SLANJA REZULTATA":["BEFORE SUBMITTING YOUR RESULT","VOR DEM EINREICHEN DEINES ERGEBNISSES"],"Kako pripremiti dokaz aktivnosti?":["How to prepare activity evidence","Wie bereitest du den Aktivitätsnachweis vor?"],"Pripremi čitljiv snimak ekrana iz aplikacije ili uređaja koji prati tvoju aktivnost.":["Prepare a readable screenshot from the app or device that tracks your activity.","Erstelle einen gut lesbaren Screenshot aus der App oder vom Gerät, das deine Aktivität aufzeichnet."],"Datum i udaljenost":["Date and distance","Datum und Distanz"],"Na dokazu moraju biti jasno vidljivi datum aktivnosti i ostvarena kilometraža. Prikaz rute je koristan kada je dostupan.":["The evidence must clearly show the activity date and distance completed. A route map is useful when available.","Auf dem Nachweis müssen das Aktivitätsdatum und die zurückgelegte Distanz deutlich zu sehen sein. Eine Streckenkarte ist hilfreich, sofern verfügbar."],"Jedna aktivnost po prijavi":["One activity per submission","Eine Aktivität pro Einreichung"],"Svaku aktivnost prijavi zasebno. Kilometri iz više prihvaćenih aktivnosti sabiraju se do ukupno najmanje 4 km.":["Submit each activity separately. Distances from multiple accepted activities are added together until you reach at least 4 km.","Reiche jede Aktivität einzeln ein. Die Distanzen mehrerer anerkannter Aktivitäten werden addiert, bis du mindestens 4 km erreichst."],"Dozvoljeni formati":["Accepted file formats","Zulässige Dateiformate"],"JPG, PNG, WEBP ili PDF. Maksimalna veličina pojedinačnog fajla je 10 MB.":["JPG, PNG, WEBP or PDF. The maximum size of each file is 10 MB.","JPG, PNG, WEBP oder PDF. Die maximale Größe einer einzelnen Datei beträgt 10 MB."],"Unesi svoj pristupni token":["Enter your access token","Gib deinen Zugangstoken ein"],
    "NOVOGODIŠNJE PUTOVANJE":["NEW YEAR JOURNEY","NEUJAHRSREISE"],
    "POČETAK PUTOVANJA":["JOURNEY BEGINS","REISEBEGINN"],
    "UPOZNAJ PRIČU":["DISCOVER THE STORY","ENTDECKE DIE GESCHICHTE"],
    "SVE SMO BLIŽE CILJU":["GETTING CLOSER TO THE FINISH","DEM ZIEL IMMER NÄHER"],
    "NOVOGODIŠNJA ZAVRŠNICA":["NEW YEAR FINALE","NEUJAHRSFINALE"],
    "PUTOVANJE ZAVRŠENO":["JOURNEY COMPLETE","REISE ABGESCHLOSSEN"],

    "MINIMALNA DISTANCA":["MINIMUM DISTANCE","MINDESTDISTANZ"],
    "Ostvari svojim tempom.":["Move at your own pace.","Bewege dich in deinem eigenen Tempo."],
    "Trčanjem, hodanjem ili drugom prihvaćenom aktivnošću.":["By running, walking or another accepted activity.","Durch Laufen, Gehen oder eine andere zugelassene Aktivität."],
    "04.01. do 15.01.2027.":["4 Jan to 15 Jan 2027","04.01. bis 15.01.2027"],
    "Za učesnike koji se prijave u produženom roku.":["For participants who register during the extended period.","Für Teilnehmende, die sich im verlängerten Zeitraum anmelden."],
    "Odakle god želiš":["From wherever you are","Von überall aus"],
    "Pripremamo stranicu za novi početak.":["Getting the page ready for a fresh start.","Wir bereiten die Seite auf einen neuen Anfang vor."],
    "© 2026/2027 Prva virtualna novogodišnja trka u Tuzli":["© 2026/2027 First Virtual New Year's Race in Tuzla","© 2026/2027 Erster virtueller Neujahrslauf in Tuzla"],
    "Tuzla, Bosna i Hercegovina":["Tuzla, Bosnia and Herzegovina","Tuzla, Bosnien und Herzegowina"],
    "Jedan izazov. Mnogo načina da se pokreneš. Iz Tuzle, otvoreno za cijeli svijet.":["One event. Many ways to get moving. From Tuzla to the whole world.","Eine Veranstaltung. Viele Wege, aktiv zu werden. Aus Tuzla in die ganze Welt."],
    "Otvoreno za učesnike iz cijelog svijeta":["Open to participants worldwide","Offen für Teilnehmende aus aller Welt"],
    "Mapa uspjeha":["Success map","Erfolgskarte"],
    "Zid finishera":["Finisher wall","Finisher-Wand"],
    "do":["to","bis"],

    "Prva virtualna novogodišnja trka u Tuzli okuplja ljude iz cijelog svijeta. Trči, hodaj, plivaj ili odaberi svoju aktivnost i ostvari najmanje 4 kilometra.":["The first virtual New Year's race in Tuzla brings people together from around the world. Run, walk, swim or choose your activity and complete at least 4 kilometres.","Der erste virtuelle Neujahrslauf in Tuzla bringt Menschen aus aller Welt zusammen. Laufe, gehe, schwimme oder wähle deine Aktivität und absolviere mindestens 4 Kilometer."],
    "Virtualnu novogodišnju trku pokrećem iz Tuzle kako bih taj poziv učinio dostupnim svima, bez obzira na iskustvo, tempo ili mjesto iz kojeg učestvuju. Dovoljno je odabrati aktivnost, napraviti prvi korak i biti dio zajedničke priče.":["I am launching the Virtual New Year's Race from Tuzla to make this invitation accessible to everyone, regardless of experience, pace or location. Choose an activity, take the first step and become part of a shared story.","Ich veranstalte den virtuellen Neujahrslauf von Tuzla aus, damit alle teilnehmen können, unabhängig von Erfahrung, Tempo oder Wohnort. Wähle eine Aktivität, mach den ersten Schritt und werde Teil einer gemeinsamen Geschichte."],
    "01.12.2026. do 15.01.2027.":["1 Dec 2026 to 15 Jan 2027","01.12.2026. bis 15.01.2027."],
    "15.12.2026. do 03.01.2027.":["15 Dec 2026 to 3 Jan 2027","15.12.2026. bis 03.01.2027."],
    "04.01.2027. do 15.01.2027.":["4 Jan 2027 to 15 Jan 2027","04.01.2027. bis 15.01.2027."],

    "Kreni svojim tempom. Ostvari najmanje 4 km kroz jednu ili više prihvaćenih aktivnosti, bilo gdje u svijetu.":["Move at your own pace. Complete at least 4 km through one or more accepted activities, anywhere in the world.","Bewege dich in deinem eigenen Tempo. Absolviere mindestens 4 km mit einer oder mehreren zugelassenen Aktivitäten, überall auf der Welt."],
    "Besplatno učešće":["Free participation","Kostenlose Teilnahme"],
    "Najmanje 4 km":["At least 4 km","Mindestens 4 km"],
    "Digitalna medalja i diploma":["Digital medal and certificate","Digitale Medaille und Urkunde"],
    "KOTIZACIJA 0 KM · PRIJAVA ONLINE":["NO ENTRY FEE · ONLINE REGISTRATION","STARTGEBÜHR 0 KM · ONLINE-ANMELDUNG"],
    "Napravi prvi korak.":["Take the first step.","Mach den ersten Schritt."],
    "Ostalo prilagodi svom ritmu.":["Make the rest fit your pace.","Passe alles Weitere deinem Tempo an."],
    "Prijava je besplatna i traje nekoliko minuta. Ostvari najmanje 4 km kroz jednu ili više prihvaćenih aktivnosti, pošalji dokaz i prati potvrđene kilometre u svom profilu.":["Registration is free and takes only a few minutes. Complete at least 4 km through one or more accepted activities, submit your evidence and track approved kilometres in your participant area.","Die Anmeldung ist kostenlos und dauert nur wenige Minuten. Absolviere mindestens 4 km mit einer oder mehreren zugelassenen Aktivitäten, reiche deinen Nachweis ein und verfolge die bestätigten Kilometer in deinem Teilnehmerbereich."],
    "0 KM kotizacija":["0 KM entry fee","0 KM Startgebühr"],
    "Bilo gdje u svijetu":["Anywhere in the world","Überall auf der Welt"],
    "Kada skupiš najmanje 4 odobrena kilometra, dobijaš digitalnu medalju i diplomu.":["Once you have at least 4 approved kilometres, you receive a digital medal and certificate.","Sobald du mindestens 4 bestätigte Kilometer erreicht hast, erhältst du eine digitale Medaille und Urkunde."],
    "ORGANIZATOR I PROVJERA":["ORGANISER AND REVIEW","VERANSTALTER UND PRÜFUNG"],
    "Transparentno organizovano,":["Organised transparently,","Transparent organisiert,"],
    "iz Tuzle.":["from Tuzla.","aus Tuzla."],
    "Virtualnu novogodišnju trku u Tuzli organizuje Maid Čorbić. Prijave se evidentiraju online, a svaka prijavljena aktivnost prolazi pregled prije nego što se kilometri uračunaju u rezultat.":["The virtual New Year's Race in Tuzla is organised by Maid Čorbić. Registrations are recorded online, and every submitted activity is reviewed before its kilometres count towards the result.","Der virtuelle Neujahrslauf in Tuzla wird von Maid Čorbić organisiert. Anmeldungen werden online erfasst und jede eingereichte Aktivität wird geprüft, bevor ihre Kilometer zum Ergebnis zählen."],
    "Jasna pravila i objavljeni rokovi":["Clear rules and published deadlines","Klare Regeln und veröffentlichte Fristen"],
    "Pregled dokaza prije priznavanja kilometara":["Evidence reviewed before kilometres are approved","Nachweisprüfung vor Anerkennung der Kilometer"],
    "Kontakt direktno s organizatorom":["Direct contact with the organiser","Direkter Kontakt mit dem Veranstalter"],
    "Kontaktiraj organizatora":["Contact the organiser","Kontaktiere den Veranstalter"],
    "PRIZNANJE ZA ZAVRŠEN IZAZOV":["FINISHER RECOGNITION","AUSZEICHNUNG FÜR DIE TEILNAHME"],
    "Tvoj trud":["Your effort","Dein Einsatz"],
    "zaslužuje priznanje.":["deserves recognition.","verdient Anerkennung."],
    "Kada ostvariš najmanje 4 odobrena kilometra u roku koji važi za tvoju prijavu, dobijaš obje digitalne nagrade.":["Complete at least 4 approved kilometres within the deadline that applies to your registration and receive both digital awards.","Erreiche mindestens 4 bestätigte Kilometer innerhalb der für deine Anmeldung geltenden Frist und erhalte beide digitalen Auszeichnungen."],
    "DIGITALNO PRIZNANJE":["DIGITAL RECOGNITION","DIGITALE AUSZEICHNUNG"],
    "Digitalna medalja":["Digital medal","Digitale Medaille"],
    "Personalizovana potvrda da si završio/la izazov i ostvario/la najmanje 4 odobrena kilometra.":["A personalised recognition of completing the challenge and achieving at least 4 approved kilometres.","Eine personalisierte Bestätigung, dass du die Herausforderung mit mindestens 4 bestätigten Kilometern abgeschlossen hast."],
    "Personalizovana diploma":["Personalised certificate","Personalisierte Urkunde"],
    "Digitalna diploma dostupna nakon pregleda i odobravanja potrebne udaljenosti.":["A digital certificate available after the required distance has been reviewed and approved.","Eine digitale Urkunde, sobald die erforderliche Distanz geprüft und bestätigt wurde."],
    "Medalju i diplomu dobija svaki učesnik koji ispuni uslove izazova. Javna rang-lista je odvojena od ovih priznanja.":["Every participant who completes the challenge receives a medal and certificate. The public leaderboard is separate from these finisher awards.","Jede Person, die die Herausforderung erfolgreich abschließt, erhält eine Medaille und Urkunde. Die öffentliche Rangliste ist von diesen Auszeichnungen getrennt."],
    "O organizatoru":["About the organiser","Über den Veranstalter"],
    "01.12.2026. do 15.01.2027.":["1 Dec 2026 to 15 Jan 2027","01.12.2026. bis 15.01.2027."],
    "Iz Tuzle kreće poziv na novogodišnji izazov koji povezuje ljude širom svijeta.":["A New Year challenge starts in Tuzla, bringing people together from around the world.","Von Tuzla aus startet eine Neujahrsherausforderung, die Menschen weltweit verbindet."],
    "Odaberi aktivnost koja ti najviše odgovara, ostvari najmanje 4 km i svaki kilometar pretvori u korak prema svom cilju.":["Choose the activity that suits you best, complete at least 4 km and turn every kilometre into a step towards your goal.","Wähle die Aktivität, die am besten zu dir passt, absolviere mindestens 4 km und mach jeden Kilometer zu einem Schritt auf dein Ziel hin."],
    "GRAD NA ZRNU SOLI":["THE CITY ON A GRAIN OF SALT","DIE STADT AUF EINEM KORN SALZ"],
    "Tuzla, grad koji pokreće.":["Tuzla, a city that moves you.","Tuzla, eine Stadt, die bewegt."],
    "Upoznaj Tuzlu iz drugačije perspektive — grad bogate priče, prepoznatljivih jezera i energije koja povezuje ljude.":["Discover Tuzla from a different perspective — a city of rich stories, distinctive lakes and an energy that brings people together.","Entdecke Tuzla aus einer anderen Perspektive — eine Stadt voller Geschichten, mit ihren charakteristischen Seen und einer Energie, die Menschen verbindet."],
    "Učitaj i pokreni video":["Load and play video","Video laden und abspielen"],
    "Video se učitava tek kada ga pokreneš.":["The video loads only when you choose to play it.","Das Video wird erst geladen, wenn du es abspielst."],
    "Video se učitava…":["Loading video…","Video wird geladen…"],
    "Video je spreman. Ako se reprodukcija ne pokrene, pritisni Play u YouTube playeru.":["The video is ready. If playback does not start, press Play in the YouTube player.","Das Video ist bereit. Falls die Wiedergabe nicht startet, drücke im YouTube-Player auf Play."],
    "Video se nije mogao učitati. Provjeri vezu i pokušaj ponovo.":["The video could not be loaded. Check your connection and try again.","Das Video konnte nicht geladen werden. Prüfe deine Verbindung und versuche es erneut."],
    "Brzina reprodukcije":["Playback speed","Wiedergabegeschwindigkeit"],
    "Brzina reprodukcije videa":["Video playback speed","Videowiedergabegeschwindigkeit"],
    "Tuzla i njena ljepota iz druge perspektive — Turistička zajednica grada Tuzla":["Tuzla and its beauty from a different perspective — Tuzla Tourist Board","Tuzla und ihre Schönheit aus einer anderen Perspektive — Tourismusverband Tuzla"],
    "PRIMJER DOKAZA":["EVIDENCE EXAMPLE","NACHWEISBEISPIEL"],
    "Pogledaj kako izgleda dokaz koji se može provjeriti":["See what a verifiable activity record looks like","So sieht ein überprüfbarer Aktivitätsnachweis aus"],
    "Na snimku moraju biti jasno vidljivi datum aktivnosti, vrsta aktivnosti i ukupna udaljenost.":["The screenshot must clearly show the activity date, activity type and total distance.","Auf dem Screenshot müssen das Aktivitätsdatum, die Aktivitätsart und die Gesamtdistanz klar erkennbar sein."],
    "ISPRAVAN PRIMJER":["ACCEPTABLE EXAMPLE","GÜLTIGES BEISPIEL"],
    "NEPOTPUN PRIMJER":["INCOMPLETE EXAMPLE","UNVOLLSTÄNDIGES BEISPIEL"],
    "ILUSTRACIJA":["ILLUSTRATION","ILLUSTRATION"],
    "SAŽETAK AKTIVNOSTI":["ACTIVITY SUMMARY","AKTIVITÄTSÜBERSICHT"],
    "AKTIVNOST":["ACTIVITY","AKTIVITÄT"],
    "SAČUVANO":["SAVED","GESPEICHERT"],
    "VRSTA AKTIVNOSTI":["ACTIVITY TYPE","AKTIVITÄTSART"],
    "PREĐENA UDALJENOST":["DISTANCE COMPLETED","ZURÜCKGELEGTE DISTANZ"],
    "DATUM AKTIVNOSTI":["ACTIVITY DATE","AKTIVITÄTSDATUM"],
    "Ponedjeljak":["Monday","Montag"],
    "PRIMJER RUTE":["ROUTE EXAMPLE","ROUTENBEISPIEL"],
    "PRIMJER PODATAKA":["SAMPLE DATA","BEISPIELDATEN"],
    "NIJE STVARNI REZULTAT":["NOT A REAL RESULT","KEIN ECHTES ERGEBNIS"],
    "Zašto je ovaj dokaz prihvatljiv?":["Why is this evidence acceptable?","Warum ist dieser Nachweis gültig?"],
    "Datum aktivnosti je čitljiv.":["The activity date is readable.","Das Aktivitätsdatum ist lesbar."],
    "Vrsta aktivnosti je jasno navedena.":["The activity type is clearly stated.","Die Aktivitätsart ist klar angegeben."],
    "Ukupna udaljenost je prikazana u kilometrima.":["The total distance is shown in kilometres.","Die Gesamtdistanz wird in Kilometern angezeigt."],
    "PREGLED AKTIVNOSTI":["ACTIVITY OVERVIEW","AKTIVITÄTSÜBERSICHT"],
    "IZREZAN SNIMAK":["CROPPED SCREENSHOT","ZUGESCHNITTENER SCREENSHOT"],
    "NEDOSTAJU PODACI":["MISSING INFORMATION","FEHLENDE ANGABEN"],
    "SAMO DIO EKRANA":["ONLY PART OF THE SCREEN","NUR EIN TEIL DES BILDSCHIRMS"],
    "VRSTA AKTIVNOSTI":["ACTIVITY TYPE","AKTIVITÄTSART"],
    "UDALJENOST":["DISTANCE","DISTANZ"],
    "Nije navedena":["Not specified","Nicht angegeben"],
    "Nije prikazan":["Not shown","Nicht angezeigt"],
    "NEPOTPUN PRIKAZ":["INCOMPLETE VIEW","UNVOLLSTÄNDIGE ANSICHT"],
    "NE MOŽE SE PROVJERITI":["CANNOT BE VERIFIED","NICHT ÜBERPRÜFBAR"],
    "Zašto ovaj dokaz nije dovoljan?":["Why is this evidence insufficient?","Warum reicht dieser Nachweis nicht aus?"],
    "Datum aktivnosti nije vidljiv.":["The activity date is not visible.","Das Aktivitätsdatum ist nicht sichtbar."],
    "Udaljenost nije čitljiva.":["The distance is not readable.","Die Distanz ist nicht lesbar."],
    "Nije navedeno o kojoj se aktivnosti radi.":["The activity type is not identified.","Die Aktivitätsart ist nicht angegeben."],
    "Važno:":["Important:","Wichtig:"],
    "Ovi prikazi su ilustracije, ne stvarni rezultati. Pošalji originalni snimak ekrana iz aplikacije ili uređaja. Nemoj mijenjati podatke niti izrezivati dio koji prikazuje datum, vrstu aktivnosti ili udaljenost.":["These are illustrations, not real results. Submit the original screenshot from your app or device. Do not alter the data or crop out the date, activity type or distance.","Diese Darstellungen sind Illustrationen und keine echten Ergebnisse. Reiche den Original-Screenshot aus deiner App oder deinem Gerät ein. Verändere keine Angaben und schneide weder Datum noch Aktivitätsart oder Distanz aus dem Bild."],
    "DATUM":["DATE","DATUM"],
    "DEC":["DEC","DEZ"],
    "NAKON SLANJA AKTIVNOSTI":["AFTER YOU SUBMIT AN ACTIVITY","NACH DEM EINREICHEN EINER AKTIVITÄT"],
    "Od prijave do digitalnog priznanja":["From submission to digital recognition","Von der Einreichung zur digitalen Auszeichnung"],
    "Četiri jasna koraka: od slanja aktivnosti, preko pregleda organizatora, do priznatih kilometara i medalje.":["Four clear steps: submit your activity, let the organiser review it, collect approved kilometres and receive your award.","Vier klare Schritte: Aktivität einreichen, vom Veranstalter prüfen lassen, bestätigte Kilometer sammeln und die Auszeichnung erhalten."],
    "Tok obrade aktivnosti":["Activity review process","Ablauf der Aktivitätsprüfung"],
    "Dokaz se pregleda":["Your evidence is reviewed","Dein Nachweis wird geprüft"],
    "Organizator provjerava podatke, dokaz i rok koji važi za tvoju prijavu. Ručni unos se posebno razmatra.":["The organiser checks the details, evidence and deadline that applies to your registration. Manual entries are reviewed separately.","Der Veranstalter prüft die Angaben, den Nachweis und die für deine Anmeldung geltende Frist. Manuelle Einträge werden gesondert geprüft."],
    "Pratiš odluku":["Check the decision","Prüfe die Entscheidung"],
    "U svom trkačkom napretku vidiš je li aktivnost na čekanju, odobrena ili odbijena.":["In your race progress area, you can see whether the activity is pending, approved or rejected.","In deinem Lauf-Fortschritt siehst du, ob die Aktivität ausstehend, bestätigt oder abgelehnt ist."],
    "Provjeri status":["Check status","Status prüfen"],
    "Ostvariš najmanje 4 km":["Reach at least 4 km","Erreiche mindestens 4 km"],
    "Sabiraju se odobrene udaljenosti u roku koji važi za tvoj datum prijave. Nakon ispunjenja uslova dobijaš medalju i diplomu.":["Approved distances are added together within the deadline for your registration date. Once you meet the requirement, you receive a medal and certificate.","Bestätigte Distanzen werden innerhalb der für dein Anmeldedatum geltenden Frist addiert. Sobald du die Voraussetzung erfüllst, erhältst du eine Medaille und eine Urkunde."],
    "Pogledaj priznanja":["View awards","Auszeichnungen ansehen"],
    "Samo odobrene aktivnosti ulaze u kilometražu. Slanje aktivnosti ne znači da su kilometri već priznati.":["Only approved activities count towards your distance. Submitting an activity does not mean its kilometres have already been approved.","Nur bestätigte Aktivitäten zählen für deine Gesamtdistanz. Das Einreichen einer Aktivität bedeutet nicht, dass die Kilometer bereits anerkannt sind."],
    "STARA ČARŠIJA":["OLD BAZAAR","ALTER BASAR"],
    "Ulica, pijaca i gradska svakodnevica":["Street, market and everyday city life","Straße, Markt und städtischer Alltag"],
    "Stare razglednice čaršije bilježe prostor u kojem su se ukrštali trgovina, susreti i svakodnevne gradske obaveze.":["Old postcards of the bazaar record a place where trade, encounters and everyday city life intersected.","Alte Postkarten des Basars zeigen einen Ort, an dem Handel, Begegnungen und der städtische Alltag zusammenkamen."],
    "Univerzitet u Tuzli ovu fotografiju opisuje kao staru tuzlansku čaršiju na mjestu gdje se Turalibegova ulica susreće s Trgom Kapija.":["The University of Tuzla identifies this photograph as the old bazaar at the meeting of Turalibegova Street and Kapija Square.","Die Universität Tuzla bezeichnet dieses Foto als den alten Basar an der Kreuzung von Turalibegova-Straße und Kapija-Platz."],
    "Sačuvani prizor vrijedan je zato što pokazuje grad iz perspektive njegovih stanovnika — kroz ulice kojima se prolazilo, radnje koje su se otvarale i ljude koji su činili čaršiju.":["The preserved view is valuable because it shows the city from the perspective of its residents: the streets they walked, the shops they opened and the people who made up the bazaar.","Die erhaltene Ansicht ist wertvoll, weil sie die Stadt aus Sicht ihrer Bewohner zeigt: die Straßen, die sie gingen, die Geschäfte, die sie öffneten, und die Menschen, die den Basar prägten."],
    "Historijska razglednica stare čaršije u Tuzli s prolaznicima i gradskim kućama":["Historical postcard of the old Tuzla bazaar, with pedestrians and town buildings","Historische Postkarte des alten Basars von Tuzla mit Passanten und Stadthäusern"],
    "Stara čaršija na spoju Turalibegove ulice i Trga Kapija":["The old bazaar where Turalibegova Street meets Kapija Square","Der alte Basar am Übergang der Turalibegova-Straße zum Kapija-Platz"],
    "Arhiv Tuzlanskog kantona / Univerzitet u Tuzli":["Tuzla Canton Archives / University of Tuzla","Archiv des Kantons Tuzla / Universität Tuzla"],
    "Univerzitet u Tuzli — Historijske fotografije Tuzle":["University of Tuzla — Historical Photographs of Tuzla","Universität Tuzla — Historische Fotografien von Tuzla"],
    "GRADSKI TRGOVI":["CITY SQUARES","STÄDTISCHE PLÄTZE"],
    "Apelov trg: pijaca 1901. godine":["Apel Square: market day in 1901","Apel-Platz: Markttag im Jahr 1901"],
    "Jedna razglednica iz 1901. godine prikazuje petkovnu pijacu na Apelovom trgu, prostoru koji danas poznajemo kao Trg slobode.":["A postcard from 1901 shows the Friday market at Apel Square, in the area now known as Freedom Square.","Eine Postkarte aus dem Jahr 1901 zeigt den Freitagsmarkt am Apel-Platz, an dem Ort, der heute als Freiheitsplatz bekannt ist."],
    "Na fotografiji se vidi otvoreni trg, gradske fasade i okupljanje ljudi. Takvi prizori podsjećaju da trgovi nisu samo arhitektonske cjeline nego i mjesta razmjene, susreta i javnog života.":["The photograph shows an open square, town façades and people gathering. Such scenes remind us that squares are not only architectural spaces but also places of exchange, encounter and public life.","Das Foto zeigt einen offenen Platz, städtische Fassaden und versammelte Menschen. Solche Szenen erinnern daran, dass Plätze nicht nur architektonische Räume, sondern auch Orte des Austauschs, der Begegnung und des öffentlichen Lebens sind."],
    "Današnji izgled trga znatno je drugačiji, ali njegova uloga gradskog okupljališta ostaje važan dio identiteta Tuzle.":["The square looks very different today, but its role as a place for the city to gather remains an important part of Tuzla’s identity.","Der Platz sieht heute ganz anders aus, doch seine Rolle als Treffpunkt der Stadt bleibt ein wichtiger Teil der Identität Tuzlas."],
    "Historijska razglednica petkovne pijace na Apelovom trgu u Tuzli":["Historical postcard of the Friday market at Apel Square in Tuzla","Historische Postkarte des Freitagsmarkts am Apel-Platz in Tuzla"],
    "Petkovna pijaca na Apelovom trgu, 1901. godina":["Friday market at Apel Square, 1901","Freitagsmarkt am Apel-Platz, 1901"],
    "Arhiva Tuzlanskog kantona / Univerzitet u Tuzli":["Tuzla Canton Archives / University of Tuzla","Archiv des Kantons Tuzla / Universität Tuzla"],
    "ULICE I ARHITEKTURA":["STREETS AND ARCHITECTURE","STRASSEN UND ARCHITEKTUR"],
    "Binertova ulica, današnja Turalibegova":["Binert Street, now Turalibegova","Binert-Straße, heute Turalibegova"],
    "Na razglednici iz ranog 20. stoljeća prikazana je Binertova ulica, današnja Turalibegova ulica. Univerzitet u Tuzli bilježi oba naziva uz historijsku fotografiju.":["A postcard from the early 20th century shows Binert Street, today’s Turalibegova Street. The University of Tuzla records both names alongside the historical photograph.","Eine Postkarte aus dem frühen 20. Jahrhundert zeigt die Binert-Straße, die heutige Turalibegova-Straße. Die Universität Tuzla nennt beide Straßennamen in ihrer Bildbeschreibung."],
    "Nizovi kuća, spratne fasade i nizovi izloga pokazuju kako je izgledala jedna od gradskih ulica u periodu kada se Tuzla ubrzano mijenjala.":["Rows of houses, multi-storey façades and shopfronts show what one of the city streets looked like during a period of rapid change in Tuzla.","Häuserreihen, mehrstöckige Fassaden und Schaufenster zeigen, wie eine der Straßen der Stadt in einer Zeit des raschen Wandels in Tuzla aussah."],
    "Promjene naziva i izgleda ulica dio su gradske historije: u njima se mogu pratiti različite uprave, stilovi gradnje i način na koji se javni prostor prilagođavao novom vremenu.":["Changes to street names and appearances are part of the city’s history, reflecting different administrations, architectural styles and the way public space adapted to new times.","Veränderungen von Straßennamen und Erscheinungsbild gehören zur Stadtgeschichte. Sie spiegeln unterschiedliche Verwaltungen, Baustile und die Anpassung des öffentlichen Raums an neue Zeiten wider."],
    "Sepija razglednica Binertove ulice, danas Turalibegove ulice, u Tuzli":["Sepia postcard of Binert Street, now Turalibegova Street, in Tuzla","Sepia-Postkarte der Binert-Straße, heute Turalibegova-Straße, in Tuzla"],
    "Binertova ulica, danas Turalibegova, početkom 20. stoljeća":["Binert Street, now Turalibegova, in the early 20th century","Binert-Straße, heute Turalibegova, zu Beginn des 20. Jahrhunderts"],
    "FuturistBiH / Univerzitet u Tuzli":["FuturistBiH / University of Tuzla","FuturistBiH / Universität Tuzla"],
    "DOLAZAK U GRAD":["ARRIVING IN THE CITY","ANKUNFT IN DER STADT"],
    "Željeznička stanica: prvi pogled na Tuzlu":["The railway station: a first view of Tuzla","Der Bahnhof: ein erster Blick auf Tuzla"],
    "Razglednica željezničke stanice čuva jedan od prizora kroz koje su putnici upoznavali Tuzlu početkom 20. stoljeća.":["The railway-station postcard preserves one of the views through which travellers first encountered Tuzla in the early 20th century.","Die Bahnhofspostkarte bewahrt eine der Ansichten, durch die Reisende Tuzla zu Beginn des 20. Jahrhunderts kennenlernten."],
    "Univerzitet u Tuzli navodi da su upravo na ovu stanicu vozom dolazile i prve žene liječnice koje su u gradu započinjale svoj profesionalni i društveni život.":["The University of Tuzla notes that the first women doctors arriving to begin their professional and social lives in the city came by train to this station.","Die Universität Tuzla weist darauf hin, dass auch die ersten Ärztinnen, die ihr berufliches und gesellschaftliches Leben in der Stadt begannen, mit dem Zug an diesem Bahnhof ankamen."],
    "Stanica je zato više od saobraćajne građevine na staroj fotografiji: ona je podsjetnik na putovanja, dolaske i veze Tuzle s drugim sredinama.":["The station is therefore more than a transport building in an old photograph: it recalls journeys, arrivals and Tuzla’s connections with other places.","Der Bahnhof ist daher mehr als ein Verkehrsbauwerk auf einer alten Fotografie: Er erinnert an Reisen, Ankünfte und Tuzlas Verbindungen zu anderen Orten."],
    "Historijska razglednica željezničke stanice u Tuzli s početka 20. stoljeća":["Historical postcard of Tuzla railway station from the early 20th century","Historische Postkarte des Bahnhofs Tuzla aus dem frühen 20. Jahrhundert"],
    "Tuzlanska željeznička stanica na historijskoj razglednici":["Tuzla railway station on a historical postcard","Der Bahnhof von Tuzla auf einer historischen Postkarte"],
    "TUZLA DANAS":["TUZLA TODAY","TUZLA HEUTE"],
    "Trg slobode: otvoreni salon grada":["Freedom Square: the city’s open-air salon","Freiheitsplatz: der offene Salon der Stadt"],
    "Trg slobode je najveći gradski trg u Bosni i Hercegovini. Njegov današnji izgled povezuje prostranu pješačku površinu, fontanu i obnovljenu baroknu zgradu.":["Freedom Square is the largest city square in Bosnia and Herzegovina. Its present-day appearance brings together a broad pedestrian space, a fountain and a restored Baroque building.","Der Freiheitsplatz ist der größte Stadtplatz in Bosnien und Herzegowina. Sein heutiges Erscheinungsbild verbindet eine großzügige Fußgängerfläche, einen Brunnen und ein restauriertes Barockgebäude."],
    "Turistička zajednica Tuzle navodi da je barokna građevina vjerna replika objekta podignutog 1900. godine, dok fontanu krase ornamenti inspirisani srednjovjekovnim stećcima.":["The Tuzla Tourist Board notes that the Baroque building is a faithful replica of a structure erected in 1900, while the fountain is decorated with motifs inspired by medieval stećci tombstones.","Der Tourismusverband Tuzla erklärt, dass das Barockgebäude eine originalgetreue Nachbildung eines 1900 errichteten Bauwerks ist; der Brunnen ist mit Motiven mittelalterlicher Stećak-Grabsteine geschmückt."],
    "Trg je uređen za susrete i različite manifestacije. Danju je gradska pozornica, a uvečer se njegov prostor preobražava svjetlom fontane i okolnih ulica.":["The square is designed for gatherings and public events. By day it is a civic stage; in the evening, the fountain and surrounding streets transform its atmosphere.","Der Platz ist für Begegnungen und verschiedene Veranstaltungen gestaltet. Tagsüber ist er eine Bühne der Stadt; am Abend verändern der Brunnen und die umliegenden Straßen seine Atmosphäre."],
    "Fontana na Trgu slobode u Tuzli osvijetljena u večernjim satima":["The fountain at Freedom Square in Tuzla illuminated at night","Der beleuchtete Brunnen auf dem Freiheitsplatz in Tuzla am Abend"],
    "Večernji prizor fontane na Trgu slobode":["Evening view of the fountain at Freedom Square","Abendansicht des Brunnens auf dem Freiheitsplatz"],
    "Turistička zajednica grada Tuzla":["Tuzla Tourist Board","Tourismusverband der Stadt Tuzla"],
    "Turistička zajednica Tuzle — Trg slobode":["Tuzla Tourist Board — Freedom Square","Tourismusverband Tuzla — Freiheitsplatz"],
    "ZELENO LICE GRADA":["THE CITY’S GREEN SIDE","DIE GRÜNE SEITE DER STADT"],
    "Slana Banja: park, sjećanje i predah":["Slana Banja: park, memory and respite","Slana Banja: Park, Erinnerung und Erholung"],
    "Slana Banja je jedno od prepoznatljivih zelenih područja Tuzle. Parkovske staze, drveće i vidikovci pružaju mirniji ritam nedaleko od gradskog središta.":["Slana Banja is one of Tuzla’s best-known green areas. Park paths, trees and viewpoints offer a quieter pace not far from the city centre.","Slana Banja ist eines der bekanntesten Grüngebiete Tuzlas. Parkwege, Bäume und Aussichtspunkte bieten unweit des Stadtzentrums einen ruhigeren Rhythmus."],
    "Prema Turističkoj zajednici grada Tuzle, memorijalni kompleks obuhvata više spomen-obilježja, aleju dugu oko 250 metara i niz staza koje vode kroz prostor sjećanja.":["According to the Tuzla Tourist Board, the memorial complex includes several monuments, an avenue about 250 metres long and a network of paths through this place of remembrance.","Nach Angaben des Tourismusverbands Tuzla umfasst die Gedenkstätte mehrere Denkmäler, eine etwa 250 Meter lange Allee und ein Wegenetz durch diesen Ort des Gedenkens."],
    "U blizini se nastavlja šetnja prema Centralnom gradskom parku i spomeniku Tvrtku I Kotromaniću. Ovaj dio grada povezuje odmor u prirodi s pažljivim odnosom prema historiji.":["Nearby, the walk continues towards the Central City Park and the monument to Tvrtko I Kotromanić. This part of the city links time outdoors with a thoughtful connection to history.","In der Nähe führt der Spaziergang weiter zum Zentralen Stadtpark und zum Denkmal für Tvrtko I. Kotromanić. Dieser Teil der Stadt verbindet Erholung im Grünen mit einem bewussten Blick auf die Geschichte."],
    "Zelena šetnica kroz park Slana Banja u Tuzli obasjana proljetnim suncem":["A green walking path through Slana Banja Park in Tuzla in the spring sunshine","Ein grüner Spazierweg durch den Park Slana Banja in Tuzla im Frühlingslicht"],
    "Šetnica i zelenilo kompleksa Slana Banja":["The walking path and greenery of the Slana Banja complex","Spazierweg und Grünanlagen des Komplexes Slana Banja"],
    "Turistička zajednica Tuzle — Slana Banja i Gradski park":["Tuzla Tourist Board — Slana Banja and City Park","Tourismusverband Tuzla — Slana Banja und Stadtpark"],
    "Arhivski prikaz starog gradskog jezgra Tuzle":["Archival view of Tuzla’s old city centre","Historische Ansicht der Altstadt von Tuzla"],
    "Arhivska fotografija Tuzle nije dostupna u ovom trenutku.":["The archival photograph of Tuzla is not available at the moment.","Das Archivfoto von Tuzla ist derzeit nicht verfügbar."],
    "Visit B&H":["Visit B&H","Visit B&H"],
    "Discover Bosnia & Herzegovina":["Discover Bosnia & Herzegovina","Discover Bosnia & Herzegowina"],
    "Brate":["Brate","Brate"],
    "Fontana u obliku neolitske posude za iskuhavanje soli na Sonom trgu u Tuzli":["Fountain shaped like a Neolithic salt-evaporation vessel at Tuzla’s Salt Square","Brunnen in Form eines neolithischen Gefäßes zur Salzgewinnung am Salzplatz von Tuzla"],
    "Fontana na Sonom trgu, obnovljenom 2004. godine":["The fountain at Salt Square, renovated in 2004","Der Brunnen am Salzplatz, der 2004 erneuert wurde"],
    "MPt / TuzlaLIVE.ba":["MPt / TuzlaLIVE.ba","MPt / TuzlaLIVE.ba"],
    "TuzlaLIVE — Fontana na Sonom trgu":["TuzlaLIVE — Fountain at Salt Square","TuzlaLIVE — Brunnen am Salzplatz"],
    "Historijska panoramska razglednica Tuzle snimljene s južne strane početkom 20. stoljeća":["Historical panoramic postcard of Tuzla, photographed from the south in the early 20th century","Historische Panoramapostkarte von Tuzla, von Süden aufgenommen, zu Beginn des 20. Jahrhunderts"],
    "Panorama Tuzle s juga, početak 20. stoljeća":["Panorama of Tuzla from the south, early 20th century","Panorama von Tuzla von Süden, Anfang des 20. Jahrhunderts"],
    "Posjetioci se kupaju u slanoj vodi na Panonskim jezerima u Tuzli":["Visitors bathing in the salt water of the Pannonian Lakes in Tuzla","Besucher baden im Salzwasser der Pannonischen Seen in Tuzla"],
    "Panonska jezera tokom ljetne sezone":["The Pannonian Lakes during the summer season","Die Pannonischen Seen während der Sommersaison"],
    "Foto: Maggi / Turistička zajednica grada Tuzla":["Photo: Maggi / Tuzla Tourist Board","Foto: Maggi / Tourismusverband der Stadt Tuzla"],
    "Turistička zajednica Tuzle — Panonska jezera":["Tuzla Tourist Board — Pannonian Lakes","Tourismusverband Tuzla — Pannonische Seen"],
    "Historijska razglednica Grand Hotela i ulice u Tuzli s početka 20. stoljeća":["Historical postcard of the Grand Hotel and a street in Tuzla from the early 20th century","Historische Postkarte des Grand Hotels und einer Straße in Tuzla vom Anfang des 20. Jahrhunderts"],
    "Grand Hotel na historijskoj razglednici Tuzle":["The Grand Hotel on a historical postcard of Tuzla","Das Grand Hotel auf einer historischen Postkarte von Tuzla"],
    "Odbrojavamo do":["Counting down to","Wir zählen bis"],
    "ponoći.":["midnight.","Mitternacht."]
});
  Object.assign(translations, {
    "PROVJERA DOKAZA":["EVIDENCE CHECK","NACHWEISPRÜFUNG"],
    "Pregled prije slanja":["Review before submitting","Prüfung vor dem Absenden"],
    "Pregledaj originalni fajl i potvrdi da su ključni podaci čitljivi.":["Review the original file and confirm that the key details are readable.","Prüfe die Originaldatei und bestätige, dass die wichtigsten Angaben lesbar sind."],
    "Čeka se fajl":["Waiting for a file","Warten auf eine Datei"],
    "Pregled dokaza će se prikazati ovdje":["Your evidence preview will appear here","Die Nachweisvorschau erscheint hier"],
    "Slika ili PDF ostaju na tvom uređaju tokom pregleda.":["The image or PDF stays on your device while you review it.","Das Bild oder PDF bleibt während der Prüfung auf deinem Gerät."],
    "ODABRANI FAJL":["SELECTED FILE","AUSGEWÄHLTE DATEI"],
    "Nije odabran fajl":["No file selected","Keine Datei ausgewählt"],
    "Otvori originalni fajl":["Open original file","Originaldatei öffnen"],
    "Ukloni fajl":["Remove file","Datei entfernen"],
    "BRZA KONTROLNA LISTA":["QUICK CHECKLIST","KURZE CHECKLISTE"],
    "Provjeri tri ključna podatka":["Check three key details","Prüfe drei wichtige Angaben"],
    "Datum aktivnosti":["Activity date","Aktivitätsdatum"],
    "Datum se jasno vidi na dokazu.":["The date is clearly visible in the evidence.","Das Datum ist auf dem Nachweis klar zu erkennen."],
    "Vrsta aktivnosti":["Activity type","Aktivitätsart"],
    "Jasno je prikazano šta si radio/la.":["The activity you completed is clearly identified.","Die ausgeführte Aktivität ist eindeutig erkennbar."],
    "Udaljenost":["Distance","Distanz"],
    "Pređeni kilometri su čitljivi.":["The distance completed is readable.","Die zurückgelegte Distanz ist lesbar."],
    "Potvrdi svaku stavku tek nakon što je provjeriš na originalnom dokazu.":["Tick each item only after checking it in the original evidence.","Markiere jeden Punkt erst, nachdem du ihn im Originalnachweis geprüft hast."],
    "Pregled se odvija lokalno u pregledniku. Fajl se ne šalje organizatoru dok ne pošalješ obrazac.":["The preview runs locally in your browser. The file is not sent to the organiser until you submit the form.","Die Vorschau läuft lokal in deinem Browser. Die Datei wird erst mit dem Absenden des Formulars an den Veranstalter übermittelt."],
    "JPG, PNG, WEBP ili PDF · do 10 MB":["JPG, PNG, WEBP or PDF · up to 10 MB","JPG, PNG, WEBP oder PDF · bis zu 10 MB"],
    "Fajl je spreman. Pregledaj dokaz.":["Your file is ready. Review the evidence.","Deine Datei ist bereit. Prüfe den Nachweis."],
    "Format fajla nije podržan. Koristi JPG, PNG, WEBP ili PDF.":["Unsupported file format. Use JPG, PNG, WEBP or PDF.","Nicht unterstütztes Dateiformat. Verwende JPG, PNG, WEBP oder PDF."],
    "Odabrani fajl je prazan. Izaberi drugi dokaz.":["The selected file is empty. Choose another file.","Die ausgewählte Datei ist leer. Wähle einen anderen Nachweis."],
    "Fajl je prevelik. Maksimalna veličina je 10 MB.":["The file is too large. The maximum size is 10 MB.","Die Datei ist zu groß. Die maximale Größe beträgt 10 MB."],
    "Pregled PDF dokumenta":["PDF document preview","PDF-Dokumentvorschau"],
    "Pregled odabranog dokaza aktivnosti":["Preview of the selected activity evidence","Vorschau des ausgewählten Aktivitätsnachweises"],
    "Slika":["Image","Bild"],
    "PDF dokument":["PDF document","PDF-Dokument"],
    "Pregled slike nije dostupan. Otvori originalni fajl i provjeri podatke.":["Image preview is unavailable. Open the original file and check the details.","Die Bildvorschau ist nicht verfügbar. Öffne die Originaldatei und prüfe die Angaben."],
    "Sve tri stavke su potvrđene. Dokaz je spreman za slanje.":["All three items are confirmed. The evidence is ready to submit.","Alle drei Punkte sind bestätigt. Der Nachweis kann eingereicht werden."],
    "Pregled završen":["Review complete","Prüfung abgeschlossen"],
    "Odaberi ispravan fajl da bi nastavili pregled.":["Choose a valid file to continue the review.","Wähle eine gültige Datei, um die Prüfung fortzusetzen."],
    "Odaberi ispravan dokaz u JPG, PNG, WEBP ili PDF formatu do 10 MB.":["Choose valid evidence in JPG, PNG, WEBP or PDF format, up to 10 MB.","Wähle einen gültigen Nachweis im Format JPG, PNG, WEBP oder PDF mit maximal 10 MB."],
    "Prije slanja potvrdi da se datum, vrsta aktivnosti i udaljenost jasno vide na dokazu.":["Before submitting, confirm that the date, activity type and distance are clearly visible in the evidence.","Bestätige vor dem Absenden, dass Datum, Aktivitätsart und Distanz im Nachweis klar zu erkennen sind."],

    "HIMNA VIRTUALNE TRKE":["VIRTUAL RACE ANTHEM","HYMNE DES VIRTUELLEN LAUFS"],
    "Pjesma posvećena Tuzli":["A song dedicated to Tuzla","Ein Lied, das Tuzla gewidmet ist"],
    "Slušaj na YouTubeu":["Listen on YouTube","Auf YouTube anhören"]

  });


  Object.assign(translations, {
    "KALENDAR DOGAĐAJA": ["EVENT SCHEDULE","VERANSTALTUNGSZEITPLAN"],
    "Vremenski okvir trke": ["Race timeline","Zeitplan des Laufs"],
    "Početak bilježenja aktivnosti": ["Activity tracking begins","Beginn der Aktivitätserfassung"],
    "Završetak glavnog perioda": ["Main period ends","Ende des Hauptzeitraums"],
    "Završetak produženog perioda": ["Extended period ends","Ende des verlängerten Zeitraums"]
  });

  const root = document.documentElement;
  window.raceTranslate = (source) => {
    const entry = translations[source];
    const lang = root.lang || "bs";
    return entry ? (lang === "en" ? entry[0] : lang === "de" ? entry[1] : source) : source;
  };
  const selector = document.querySelector("#language-select");
  const themeButton = document.querySelector("#theme-toggle");
  const originalNodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const original = node.nodeValue.trim();
    if (original && (translations[original] || original.includes(" — ") || original.includes(" – "))) originalNodes.push({node, original, prefix:node.nodeValue.match(/^\s*/)?.[0] || "", suffix:node.nodeValue.match(/\s*$/)?.[0] || ""});
  }
  function applyLanguage(lang) {
    const selected = translations && (lang === "en" || lang === "de") ? lang : "bs";
    originalNodes.forEach(({node,original,prefix,suffix}) => {
      const entry = translations[original];
      const translated = selected === "bs" || !entry ? original : entry[selected === "en" ? 0 : 1];
      const polished = translated.split(" — ").join(", ").split(" – ").join(" - ");
      node.nodeValue = prefix + polished + suffix;
    });
    document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((field) => {
      const source = field.dataset.originalPlaceholder || field.getAttribute("placeholder");
      if (!field.dataset.originalPlaceholder) field.dataset.originalPlaceholder = source;
      const entry = translations[source];
      if (entry) field.setAttribute("placeholder", selected === "bs" ? source : entry[selected === "en" ? 0 : 1]);
    });
    root.lang = selected;
    const registrationSubmit = document.querySelector(".registration-submit");
    if (registrationSubmit) {
      const submitLabels = {
        bs: "Pošalji prijavu",
        en: "Submit registration",
        de: "Anmeldung senden"
      };
      registrationSubmit.setAttribute("aria-label", submitLabels[selected] || submitLabels.bs);
    }
    const a11yLabels = {
      bs: { widget: "Pristupačnost", open: "Otvori postavke pristupačnosti", close: "Zatvori postavke pristupačnosti", group: "Podešavanja prikaza" },
      en: { widget: "Accessibility", open: "Open accessibility settings", close: "Close accessibility settings", group: "Display preferences" },
      de: { widget: "Barrierefreiheit", open: "Einstellungen zur Barrierefreiheit öffnen", close: "Einstellungen zur Barrierefreiheit schließen", group: "Anzeigeeinstellungen" }
    };
    const a11yCopy = a11yLabels[selected] || a11yLabels.bs;
    document.querySelectorAll("#nav-a11y-open, #nav-a11y-open-desktop").forEach((button) => {
      button.setAttribute("aria-label", a11yCopy.open);
      button.title = a11yCopy.widget;
    });
    document.querySelector("#a11y-title")?.replaceChildren(document.createTextNode(a11yCopy.widget));
    const a11yClose = document.querySelector("#a11y-panel-close");
    if (a11yClose) {
      a11yClose.setAttribute("aria-label", a11yCopy.close);
      a11yClose.title = a11yCopy.close;
    }
    document.querySelector(".a11y-panel-content")?.setAttribute("aria-label", a11yCopy.group);
    if (selector) selector.value = selected;
    const languageFlag = document.querySelector("#language-flag");
    if (languageFlag) {
      const flags = {
        bs: '<rect width="30" height="20" fill="#002395"/><path d="M8 0H30V20Z" fill="#FECB00"/><path d="M8 0L30 20" stroke="#fff" stroke-width="1.1"/>',
        en: '<rect width="30" height="20" fill="#24406F"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="5"/><path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" stroke-width="2.1"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="7"/><path d="M15 0V20M0 10H30" stroke="#C8102E" stroke-width="3.2"/>',
        de: '<rect width="30" height="6.67" y="0" fill="#111"/><rect width="30" height="6.67" y="6.67" fill="#D00"/><rect width="30" height="6.66" y="13.34" fill="#FFCE00"/>'
      };
      languageFlag.innerHTML = flags[selected] || flags.bs;
    }
    document.title = selected === "en" ? "First Virtual New Year’s Race in Tuzla | 2026/2027" : selected === "de" ? "Erster virtueller Neujahrslauf in Tuzla | 2026/2027" : "Prva virtualna novogodišnja trka u Tuzli | 2026/2027";
    const description = selected === "en" ? "A free virtual sports challenge from Tuzla. Complete at least 4 kilometres through running, walking, cycling, swimming or another accepted activity." : selected === "de" ? "Eine kostenlose virtuelle Sportherausforderung aus Tuzla. Absolviere mindestens 4 Kilometer durch Laufen, Gehen, Radfahren, Schwimmen oder eine andere zugelassene Aktivität." : "Prva virtualna novogodišnja trka u Tuzli. Besplatan sportski izazov za sve, uz najmanje 4 kilometra aktivnosti. Iz Tuzle, pokret za cijeli svijet.";
    const descriptionMeta = document.querySelector('meta[name="description"]'); if(descriptionMeta) descriptionMeta.content = description;
    const ogTitle = document.querySelector('meta[property="og:title"]'); if(ogTitle) ogTitle.content = document.title;
    const ogDescription = document.querySelector('meta[property="og:description"]'); if(ogDescription) ogDescription.content = description;
    if(selector) selector.setAttribute("aria-label",selected==="en"?"Choose language":selected==="de"?"Sprache wählen":"Odaberi jezik");
    const isDark = root.dataset.theme === "dark";
    const labels = selected === "en"
      ? {theme:"Theme",dark:"Dark theme",light:"Light theme",enable:"Enable dark theme",disable:"Enable light theme",menu:"Main navigation",countdown:"Countdown to registration opening"}
      : selected === "de"
        ? {theme:"Design",dark:"Dunkles Design",light:"Helles Design",enable:"Dunkles Design einschalten",disable:"Helles Design einschalten",menu:"Hauptnavigation",countdown:"Countdown bis zum Anmeldestart"}
        : {theme:"Tema",dark:"Tamna tema",light:"Svijetla tema",enable:"Uključi tamnu temu",disable:"Uključi svijetlu temu",menu:"Glavna navigacija",countdown:"Odbrojavanje do otvaranja prijava"};
    if (themeButton) {
      const label = themeButton.querySelector(".theme-label");
      const icon = themeButton.querySelector(".theme-icon");
      themeButton.setAttribute("aria-label", isDark ? labels.disable : labels.enable);
      themeButton.title = isDark ? labels.disable : labels.enable;
      themeButton.setAttribute("aria-pressed", String(isDark));
      if (label) label.textContent = isDark ? labels.dark : labels.light;
      if (icon) icon.dataset.mode = isDark ? "dark" : "light";
      themeButton.classList.toggle("is-active", isDark);
    }
    const nav = document.querySelector("#glavna-navigacija"); if(nav) nav.setAttribute("aria-label",labels.menu);
    const countdown = document.querySelector(".registration-countdown"); if(countdown) countdown.setAttribute("aria-label",labels.countdown);

    const challengeCard = document.querySelector(".hero-event-card.challenge-glow-card");
    if (challengeCard) challengeCard.setAttribute("aria-label", selected === "en" ? "Virtual sports challenge information" : selected === "de" ? "Informationen zur virtuellen Sportherausforderung" : "Osnovne informacije o virtualnom sportskom izazovu");
    const distanceCopy = document.querySelector(".challenge-distance-copy");
    if (distanceCopy) distanceCopy.setAttribute("aria-label", selected === "en" ? "Minimum distance: 4 kilometres" : selected === "de" ? "Mindestdistanz: 4 Kilometer" : "Minimalna distanca: 4 kilometra");
    const loader = document.querySelector("#winter-preloader");
    if (loader) loader.setAttribute("aria-label", selected === "en" ? "Preparing the page" : selected === "de" ? "Seite wird vorbereitet" : "Priprema stranice");
    const loaderProgress = document.querySelector("#preloader-progress");
    if (loaderProgress) loaderProgress.setAttribute("aria-label", selected === "en" ? "Page loading" : selected === "de" ? "Seite wird geladen" : "Učitavanje stranice");
    const organizerImage = document.querySelector("[data-alt-en][data-alt-de]"); if(organizerImage) organizerImage.alt = selected === "en" ? organizerImage.dataset.altEn : selected === "de" ? organizerImage.dataset.altDe : "Maid Čorbić, rekreativni trkač iz Tuzle";
    const worldMap = document.querySelector(".world-map-art"); if(worldMap) worldMap.setAttribute("aria-label", selected === "en" ? "Stylised world map highlighting Tuzla" : selected === "de" ? "Stilisierte Weltkarte mit markiertem Tuzla" : "Stilizirana mapa svijeta s označenom Tuzlom");
    const menuButton = document.querySelector(".menu-toggle");
    if(menuButton) {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-label", selected === "en" ? (open ? "Close menu" : "Open menu") : selected === "de" ? (open ? "Menü schließen" : "Menü öffnen") : (open ? "Zatvori meni" : "Otvori meni"));
    }
    window.dispatchEvent(new Event("race-language-change"));
  }
  if(selector) { selector.addEventListener("change",()=>applyLanguage(selector.value)); }
  const savedLang = (()=>{try{return localStorage.getItem("race-language")||"bs"}catch{return "bs"}})();
  if(selector) { selector.addEventListener("change",()=>{try{localStorage.setItem("race-language",selector.value)}catch{}}); }
  applyLanguage(savedLang);

  const themeChoices = [
    { id: "light", bs: "Svijetla", en: "Light", de: "Hell", icon: "○" },
    { id: "dark", bs: "Tamna", en: "Dark", de: "Dunkel", icon: "◐" }
  ];
  const themeMenu = document.createElement("div");
  themeMenu.className = "theme-menu";
  themeMenu.id = "theme-menu";
  themeMenu.setAttribute("role", "group");
  themeMenu.setAttribute("aria-label", "Odabir teme");
  themeMenu.hidden = true;
  if (themeButton) {
    themeButton.setAttribute("aria-haspopup", "true");
    themeButton.setAttribute("aria-controls", "theme-menu");
    themeButton.setAttribute("aria-expanded", "false");
    themeButton.parentElement.append(themeMenu);
  }
  function renderThemeMenu() {
    const lang = root.lang === "en" || root.lang === "de" ? root.lang : "bs";
    themeMenu.setAttribute("aria-label", lang === "en" ? "Choose a colour theme" : lang === "de" ? "Farbschema auswählen" : "Odabir teme");
    themeMenu.replaceChildren();
    themeChoices.forEach((choice) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "theme-menu-option";
      item.dataset.themeChoice = choice.id;
      item.setAttribute("aria-pressed", String((root.dataset.palette || "light") === choice.id));
      const mark = document.createElement("span");
      mark.className = "theme-menu-swatch theme-menu-swatch-" + choice.id;
      mark.setAttribute("aria-hidden", "true");
      const name = document.createElement("span");
      name.textContent = choice[lang];
      const selected = document.createElement("span");
      selected.className = "theme-menu-check";
      selected.textContent = (root.dataset.palette || "light") === choice.id ? "✓" : "";
      selected.setAttribute("aria-hidden", "true");
      item.append(mark, name, selected);
      item.addEventListener("click", () => {
        setTheme(choice.id);
        closeThemeMenu();
        themeButton?.focus();
      });
      themeMenu.append(item);
    });
  }
  function closeThemeMenu() {
    themeMenu.hidden = true;
    themeButton?.setAttribute("aria-expanded", "false");
  }
  function setTheme(theme) {
    const selectedTheme = themeChoices.some((choice) => choice.id === theme) ? theme : "light";
    const dark = selectedTheme !== "light";
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.palette = selectedTheme;
    if (themeButton) {
      themeButton.setAttribute("aria-pressed", String(dark));
      const icon = themeButton.querySelector(".theme-icon");
      if (icon) icon.dataset.mode = selectedTheme;
    }
    try { localStorage.setItem("race-theme", selectedTheme); } catch {}
    renderThemeMenu();
    applyLanguage(selector ? selector.value : "bs");
  }
  let initialTheme = "light";
  try { initialTheme = localStorage.getItem("race-theme") || "light"; } catch {}
  setTheme(initialTheme);
  if (themeButton) {
    // A single tap immediately switches the complete site palette.
    themeButton.removeAttribute("aria-haspopup");
    themeButton.removeAttribute("aria-controls");
    themeButton.setAttribute("aria-expanded", "false");
    themeMenu.hidden = true;
    themeButton.addEventListener("click", () => {
      const current = root.dataset.palette || "light";
      setTheme(current === "dark" ? "light" : "dark");
      themeMenu.hidden = true;
      themeButton.setAttribute("aria-expanded", "false");
    });
    window.addEventListener("race-language-change", renderThemeMenu);
  }
})();