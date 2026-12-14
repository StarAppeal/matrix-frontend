import { OPERATOR, operatorAddress } from "./operator";
import { LegalDocument, LegalLanguage } from "./types";

// Retention periods must match the code: backend logger (14 d), account cleanup job (30 d), guest TTL (24 h),
// backup/mongo-backup.sh in the deployment repo (7 d)
export const PRIVACY: Record<LegalLanguage, LegalDocument> = {
    de: {
        title: "Datenschutzerklärung",
        updated: "Stand: 14. Dezember 2026",
        sections: [
            {
                heading: "1. Verantwortlicher",
                blocks: [operatorAddress().join("\n"), `E-Mail: ${OPERATOR.email}`],
            },
            {
                heading: "2. Überblick",
                blocks: [
                    "LED Matrix steuert LED-Matrizen (echte Geräte und eine virtuelle Matrix im Browser). Wir verarbeiten nur die Daten, die dafür nötig sind. Es gibt keine Werbung, kein Tracking, keine Analyse-Tools und keinen Verkauf von Daten.",
                ],
            },
            {
                heading: "3. Hosting und Cloudflare",
                blocks: [
                    "Die Anwendung läuft auf einem gemieteten Server der netcup GmbH (Emmy-Noether-Straße 10, 76131 Karlsruhe) in Nürnberg, Deutschland; mit netcup besteht ein Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO). Alle Anfragen erreichen ihn über Cloudflare (Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA), das die Verbindung weiterleitet und vor Angriffen schützt. Cloudflare entschlüsselt dafür die Verbindung und verarbeitet deine IP-Adresse, die aufgerufene Adresse, den Zeitpunkt, Angaben deines Browsers und die übertragenen Inhalte.",
                    "Das Video auf der Startseite liegt bei Cloudflare R2 und wird erst geladen, wenn du es abspielst. Diese Anfrage geht direkt an Cloudflare, nicht an unseren Server; verarbeitet werden dieselben Angaben.",
                    "Rechtsgrundlage ist unser berechtigtes Interesse an einem sicheren und erreichbaren Dienst (Art. 6 Abs. 1 lit. f DSGVO). Cloudflare ist unter dem EU-US Data Privacy Framework zertifiziert (Angemessenheitsbeschluss, Art. 45 DSGVO); ergänzend gelten Standardvertragsklauseln (Art. 46 DSGVO).",
                ],
            },
            {
                heading: "4. Server-Protokolle",
                blocks: [
                    "Der Server protokolliert technische Ereignisse, um Fehler zu finden und Missbrauch zu erkennen: Zeitpunkt, Kontokennung und Benutzername, aufgerufene Funktion und Fehlermeldungen. Einzelne Einträge enthalten weitere Angaben zum Vorgang: die Koordinaten deines Standorts (Wetter), die Adresse eines geladenen Covers (Musik), den Speicherpfad eines hochgeladenen Bildes oder die Kennung eines API-Schlüssels. Die IP-Adresse steht nur im Protokoll, wenn eine Verbindung abgelehnt wird. Die Protokolle werden nach 14 Tagen gelöscht.",
                    "Zum Schutz vor Missbrauch (etwa zu vielen Anmeldeversuchen) zählt der Server Anfragen je IP-Adresse. Diese Zähler liegen nur im Arbeitsspeicher und verfallen nach höchstens 24 Stunden.",
                    "Außerdem zählt der Server, wie oft die Startseite aufgerufen, die Demo gestartet und „Interesse melden“ angeklickt wird. Gespeichert wird nur die Summe pro Tag, ohne IP-Adresse, Cookie oder andere Kennung; auf dich lässt sich daraus nicht schließen.",
                    "Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.",
                ],
            },
            {
                heading: "5. Benutzerkonto",
                blocks: [
                    "Konten werden derzeit nur vom Betreiber angelegt, eine öffentliche Registrierung gibt es nicht. Zu deinem Konto speichern wir:",
                    [
                        "Benutzername und Passwort (nur als Hash, nie im Klartext)",
                        "Zeitzone und Standort (Ortsname und Koordinaten, für Uhrzeit und Wetter)",
                        "optional deinen Last.fm-Benutzernamen",
                        "Einstellungen und Inhalte der Matrix: Modus, Texte, Zeichnungen, Farben, Werte des Haustiers",
                        "verbundene Geräte: Name, Hardware-Kennung, Firmware-Version, Zeitpunkt der Kopplung, Online-Status und letzter Kontakt; WLAN-Zugangsdaten bleiben auf dem Gerät",
                        "API-Schlüssel (nur als Hash), dazu Name, Anfang des Schlüssels und Zeitpunkt der letzten Nutzung",
                    ],
                    "Rechtsgrundlage ist die Bereitstellung des Dienstes, den du nutzt (Art. 6 Abs. 1 lit. b DSGVO). Ohne Benutzername und Passwort können wir kein Konto führen. Die Daten bleiben gespeichert, bis das Konto gelöscht wird. Ein gelöschtes Konto kann 30 Tage lang wiederhergestellt werden und wird danach mit allen Inhalten endgültig entfernt. Um dein Konto löschen zu lassen, schreib an die oben genannte E-Mail-Adresse. Verlangst du ausdrücklich die Löschung, entfernen wir das Konto sofort endgültig, ohne die 30 Tage abzuwarten.",
                ],
            },
            {
                heading: "6. Cookie und Speicher im Browser",
                blocks: [
                    "Nach der Anmeldung setzen wir das Cookie „auth-token“. Es enthält dein Anmeldetoken, ist für Skripte nicht lesbar und gilt 24 Stunden, mit „Angemeldet bleiben“ 30 Tage, im Demo-Zugang bis zu dessen Ablauf.",
                    "Im Speicher deines Browsers (localStorage) merken wir uns die gewählte Sprache, die Darstellung (hell oder dunkel), unfertige Zeichnungen (unter deiner Kontokennung) und den Modus vor dem Ausschalten, beides bis du dich abmeldest, und ob du die Einführung schon gesehen hast. Im Demo-Zugang liegt der Demo-API-Schlüssel nur für die Dauer des Tabs im sessionStorage. In der App für Mobilgeräte liegt das Anmeldetoken im geschützten Speicher des Geräts.",
                    "Diese Speicherungen sind für den Dienst, den du ausdrücklich nutzt, unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Andere Cookies setzen wir nicht.",
                ],
            },
            {
                heading: "7. Demo-Zugang",
                blocks: [
                    "Wenn du den Demo-Zugang startest, legen wir ein vorübergehendes Konto mit einem zufälligen Namen an, ohne Angaben zu deiner Person. Aus der Zeitzone deines Browsers wählen wir eine nahe Großstadt für das Wetter. Musik kommt aus einer festen Demo-Liste, ohne Last.fm.",
                    "Das Konto und alle Inhalte, die du darin anlegst, werden nach 24 Stunden automatisch gelöscht. Pro IP-Adresse sind nur wenige Starts je Stunde und je Tag möglich (Zähler wie unter 4). Rechtsgrundlage: Art. 6 Abs. 1 lit. b und f DSGVO.",
                ],
            },
            {
                heading: "8. Hochgeladene Bilder",
                blocks: [
                    "Bilder und GIFs, die du hochlädst, speichern wir bei Cloudflare R2 (Cloudflare, Inc., s. o.). Als Speicherort ist Westeuropa angefordert, Cloudflare garantiert das aber nicht. Die Dateien bleiben gespeichert, bis du sie oder dein Konto löschst. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.",
                ],
            },
            {
                heading: "9. Datenbank",
                blocks: [
                    "Die Kontodaten liegen in einer Datenbank bei MongoDB Atlas (MongoDB, Inc., 1633 Broadway, New York, NY 10019, USA), Rechenzentrum in Frankfurt am Main. Für eine Übermittlung in die USA gilt das EU-US Data Privacy Framework bzw. Standardvertragsklauseln (Art. 46 DSGVO). Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.",
                ],
            },
            {
                heading: "10. Last.fm",
                blocks: [
                    "Wenn du deinen Last.fm-Benutzernamen hinterlegst, fragt unser Server regelmäßig bei Last.fm (Last.fm Ltd., London, Vereinigtes Königreich) ab, welchen Titel du gerade hörst, und lädt das Cover. Übermittelt wird dein Last.fm-Benutzername, nicht deine IP-Adresse. Für das Vereinigte Königreich besteht ein Angemessenheitsbeschluss. Du kannst die Verbindung in den Einstellungen jederzeit trennen. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.",
                ],
            },
            {
                heading: "11. Wetter und Ortssuche",
                blocks: [
                    "Für das Wetter im Uhr-Modus sendet unser Server die Koordinaten deines Standorts an OpenWeather (OpenWeather Ltd., London, Vereinigtes Königreich), für die Ortssuche in den Einstellungen deinen Suchbegriff. Deine IP-Adresse wird dabei nicht übermittelt. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.",
                ],
            },
            {
                heading: "12. Datensicherung",
                blocks: [
                    "Die Datenbank wird täglich verschlüsselt auf einem eigenen Rechner des Verantwortlichen in Deutschland gesichert. Jede Sicherung wird nach 7 Tagen gelöscht. Gelöschte Daten, auch aus dem Demo-Zugang, können deshalb bis zu 7 Tage in einer Sicherung verbleiben. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.",
                ],
            },
            {
                heading: "13. Kontakt per E-Mail",
                blocks: [
                    "Wenn du uns eine E-Mail schreibst, verarbeiten wir deine E-Mail-Adresse und den Inhalt deiner Nachricht, um deine Anfrage zu beantworten. Die E-Mail liegt dafür im Postfach bei unserem E-Mail-Anbieter mailbox.org (Heinlein Hosting GmbH, Schwedter Straße 8/9A, 10119 Berlin), mit dem ein Vertrag zur Auftragsverarbeitung besteht. Wir löschen sie, wenn deine Anfrage erledigt ist und keine gesetzliche Aufbewahrungspflicht entgegensteht. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO, wenn es um dein Konto geht, sonst Art. 6 Abs. 1 lit. f DSGVO.",
                    "Schreibst du über „Interesse melden“ an interest@starappeal.tech, heben wir deine E-Mail auf, um die Nachfrage einzuschätzen und dir einmal Bescheid zu geben, falls die Matrix erhältlich wird. Weitere Werbung schicken wir dir nicht. Wir löschen die E-Mail spätestens 12 Monate nach Eingang, auf Wunsch jederzeit früher. Rechtsgrundlage ist deine Einwilligung, die du mit der E-Mail gibst (Art. 6 Abs. 1 lit. a DSGVO). Du kannst sie jederzeit per E-Mail widerrufen (Art. 7 Abs. 3 DSGVO).",
                ],
            },
            {
                heading: "14. Deine Rechte",
                blocks: [
                    "Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18) und Datenübertragbarkeit (Art. 20). Schreib dafür an die oben genannte E-Mail-Adresse.",
                    "Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren, insbesondere in dem EU-Staat, in dem du wohnst (Art. 77 DSGVO).",
                    "Eine automatisierte Entscheidungsfindung oder ein Profiling findet nicht statt.",
                ],
            },
            {
                heading: "15. Widerspruchsrecht",
                blocks: [
                    "Soweit wir Daten auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO verarbeiten (Abschnitte 3, 4, 7, 12 und 13), kannst du dieser Verarbeitung jederzeit aus Gründen widersprechen, die sich aus deiner besonderen Situation ergeben (Art. 21 DSGVO). Schreib dafür an die oben genannte E-Mail-Adresse.",
                ],
            },
            {
                heading: "16. Änderungen",
                blocks: [
                    "Wir passen diese Erklärung an, wenn sich der Dienst ändert. Es gilt die hier veröffentlichte Fassung.",
                ],
            },
        ],
    },
    en: {
        title: "Privacy policy",
        updated: "Last updated: 14 December 2026",
        note: "This translation is provided for convenience; the German version is legally binding.",
        sections: [
            {
                heading: "1. Controller",
                blocks: [operatorAddress().join("\n"), `Email: ${OPERATOR.email}`],
            },
            {
                heading: "2. Overview",
                blocks: [
                    "LED Matrix controls LED matrices (real devices and a virtual matrix in the browser). We only process the data needed for that. There are no ads, no tracking, no analytics tools and no sale of data.",
                ],
            },
            {
                heading: "3. Hosting and Cloudflare",
                blocks: [
                    "The application runs on a rented server of netcup GmbH (Emmy-Noether-Straße 10, 76131 Karlsruhe, Germany) in Nuremberg, Germany; a data processing agreement (Art. 28 GDPR) is in place with netcup. All requests reach it through Cloudflare (Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA), which forwards the connection and protects against attacks. To do so, Cloudflare decrypts the connection and processes your IP address, the requested address, the time, details about your browser and the transmitted content.",
                    "The video on the start page is stored at Cloudflare R2 and only loads when you play it. That request goes to Cloudflare directly, not to our server; the same details are processed.",
                    "The legal basis is our legitimate interest in a secure and available service (Art. 6(1)(f) GDPR). Cloudflare is certified under the EU-US Data Privacy Framework (adequacy decision, Art. 45 GDPR); standard contractual clauses apply in addition (Art. 46 GDPR).",
                ],
            },
            {
                heading: "4. Server logs",
                blocks: [
                    "The server logs technical events to find errors and detect abuse: time, account identifier and username, the function called and error messages. Some entries hold further details about the event: the coordinates of your location (weather), the address of a loaded cover (music), the storage path of an uploaded image or the identifier of an API key. The IP address is logged only when a connection is refused. Logs are deleted after 14 days.",
                    "To prevent abuse (such as too many login attempts), the server counts requests per IP address. These counters exist only in memory and expire after 24 hours at most.",
                    "The server also counts how often the start page is opened, the demo is started and “Register interest” is clicked. Only the total per day is stored, without IP address, cookie or any other identifier; it cannot be traced back to you.",
                    "Legal basis: Art. 6(1)(f) GDPR.",
                ],
            },
            {
                heading: "5. User account",
                blocks: [
                    "Accounts are currently created by the operator only; there is no public sign-up. For your account we store:",
                    [
                        "username and password (only as a hash, never in plain text)",
                        "timezone and location (place name and coordinates, for time and weather)",
                        "optionally your Last.fm username",
                        "matrix settings and content: mode, texts, drawings, colors, pet stats",
                        "connected devices: name, hardware ID, firmware version, time of pairing, online status and last contact; Wi-Fi credentials stay on the device",
                        "API keys (only as a hash), plus their name, the start of the key and the time of last use",
                    ],
                    "The legal basis is providing the service you use (Art. 6(1)(b) GDPR). We cannot run an account without a username and password. The data is kept until the account is deleted. A deleted account can be restored for 30 days and is then removed permanently with all its content. To have your account deleted, write to the email address above. If you explicitly request erasure, we remove the account permanently right away instead of waiting 30 days.",
                ],
            },
            {
                heading: "6. Cookie and browser storage",
                blocks: [
                    "After you sign in we set the cookie “auth-token”. It holds your sign-in token, cannot be read by scripts and is valid for 24 hours, 30 days with “Stay logged in”, and in the demo until the demo expires.",
                    "Your browser's storage (localStorage) keeps your chosen language, theme (light or dark), unfinished drawings (under your account identifier) and the mode before switching off, both until you log out, and whether you have seen the introduction. In the demo, the demo API key is kept in sessionStorage for the lifetime of the tab only. In the mobile app, the sign-in token is kept in the device's protected storage.",
                    "This storage is strictly necessary for the service you explicitly use (§ 25(2) no. 2 TDDDG). We set no other cookies.",
                ],
            },
            {
                heading: "7. Demo access",
                blocks: [
                    "When you start the demo, we create a temporary account with a random name and no details about you. From your browser's timezone we pick a nearby big city for the weather. Music comes from a fixed demo list, without Last.fm.",
                    "The account and everything you create in it are deleted automatically after 24 hours. Only a few starts per hour and per day are possible per IP address (counters as in section 4). Legal basis: Art. 6(1)(b) and (f) GDPR.",
                ],
            },
            {
                heading: "8. Uploaded images",
                blocks: [
                    "Images and GIFs you upload are stored at Cloudflare R2 (Cloudflare, Inc., see above). Western Europe is requested as the storage location, but Cloudflare does not guarantee it. Files are kept until you delete them or your account. Legal basis: Art. 6(1)(b) GDPR.",
                ],
            },
            {
                heading: "9. Database",
                blocks: [
                    "Account data is stored in a database at MongoDB Atlas (MongoDB, Inc., 1633 Broadway, New York, NY 10019, USA), data center in Frankfurt am Main. Any transfer to the USA is covered by the EU-US Data Privacy Framework or standard contractual clauses (Art. 46 GDPR). Legal basis: Art. 6(1)(b) GDPR.",
                ],
            },
            {
                heading: "10. Last.fm",
                blocks: [
                    "If you add your Last.fm username, our server regularly asks Last.fm (Last.fm Ltd., London, United Kingdom) which track you are playing and loads its cover. Your Last.fm username is sent, not your IP address. An adequacy decision exists for the United Kingdom. You can disconnect at any time in the settings. Legal basis: Art. 6(1)(b) GDPR.",
                ],
            },
            {
                heading: "11. Weather and place search",
                blocks: [
                    "For the weather in clock mode, our server sends the coordinates of your location to OpenWeather (OpenWeather Ltd., London, United Kingdom), and for the place search in the settings your search term. Your IP address is not sent. Legal basis: Art. 6(1)(b) GDPR.",
                ],
            },
            {
                heading: "12. Backups",
                blocks: [
                    "The database is backed up daily, encrypted, on a computer owned by the controller in Germany. Each backup is deleted after 7 days, so deleted data, including demo data, may remain in a backup for up to 7 days. Legal basis: Art. 6(1)(f) GDPR.",
                ],
            },
            {
                heading: "13. Contact by email",
                blocks: [
                    "If you email us, we process your email address and the content of your message to answer your request. For that, the email is kept in our mailbox at our email provider mailbox.org (Heinlein Hosting GmbH, Schwedter Straße 8/9A, 10119 Berlin, Germany), with whom we have a data processing agreement. We delete it once your request is settled, unless a statutory retention period applies. Legal basis: Art. 6(1)(b) GDPR where it concerns your account, otherwise Art. 6(1)(f) GDPR.",
                    "If you write to interest@starappeal.tech via “Register interest”, we keep your email to gauge demand and to let you know once if the matrix becomes available. We send you no other marketing. We delete the email at the latest 12 months after it arrives, or earlier on request. The legal basis is your consent, given by sending the email (Art. 6(1)(a) GDPR). You can withdraw it at any time by email (Art. 7(3) GDPR).",
                ],
            },
            {
                heading: "14. Your rights",
                blocks: [
                    "You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18) and data portability (Art. 20). To do so, write to the email address above.",
                    "You can also lodge a complaint with a data protection supervisory authority, in particular in the EU country where you live (Art. 77 GDPR).",
                    "There is no automated decision-making or profiling.",
                ],
            },
            {
                heading: "15. Right to object",
                blocks: [
                    "Where we process data on the basis of Art. 6(1)(f) GDPR (sections 3, 4, 7, 12 and 13), you may object to that processing at any time on grounds relating to your particular situation (Art. 21 GDPR). To do so, write to the email address above.",
                ],
            },
            {
                heading: "16. Changes",
                blocks: ["We update this policy when the service changes. The version published here applies."],
            },
        ],
    },
};
