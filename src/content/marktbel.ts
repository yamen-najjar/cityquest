import type { Locale } from '@/i18n/config';

const l = (nl: string, en: string, de: string, ar: string): Record<Locale, string> => ({ nl, en, de, ar });

export const bell = {
  title: l('De verdwenen marktbel', 'The Missing Market Bell', 'Die verschwundene Marktglocke', 'لغز جرس السوق المفقود'),
  tag: l('Gratis mini-zaak · Arnhem · 15–20 min', 'Free mini case · Arnhem · 15–20 min', 'Gratis-Kurzfall · Arnheim · 15–20 Min.', 'قضية قصيرة مجانية · أرنم · ١٥–٢٠ دقيقة'),
  intro: l('Vlak voor de laatste markt van het jaar verdwijnt de koperen bel. Zonder bel geen openingsslag. Op de Korenmarkt ligt alleen een gescheurd kraamplan. Wie heeft de bel veilig opgeborgen?',
    'Just before the last market of the year, the brass bell disappears. No bell, no opening chime. All that remains on the Korenmarkt is a torn stall plan. Who put the bell away?',
    'Kurz vor dem letzten Markt des Jahres ist die Messingglocke weg. Ohne ihren Klang kann der Markt nicht beginnen. Auf dem Korenmarkt liegt nur ein zerrissener Standplan. Wer hat die Glocke verwahrt?',
    'اختفى الجرس النحاسي قبيل آخر سوق لهذا العام. لن يبدأ السوق من دون رنّته. لم يبقَ في ساحة كورنماركت سوى مخطط ممزّق للأكشاك. من حفظ الجرس في مكان آمن؟'),
  note: l('Fictief spel op één plein. Alle aanwijzingen staan op het scherm. Speel zittend of thuis, zonder gps, camera of account.',
    'A fictional case on one square. All clues are on screen. Play seated or at home, without GPS, camera or account.',
    'Ein erfundener Fall auf einem Platz. Alle Hinweise stehen auf dem Bildschirm. Im Sitzen oder zu Hause spielbar, ohne GPS, Kamera oder Konto.',
    'قضية خيالية في ساحة واحدة. كل الأدلة على الشاشة. العب جالسًا أو في المنزل من دون تحديد الموقع أو كاميرا أو حساب.'),
  start: l('Start de mini-zaak', 'Start mini case', 'Kurzfall starten', 'ابدأ القضية القصيرة'),
  again: l('Nog eens spelen', 'Play again', 'Noch einmal spielen', 'العب مجددًا'),
  map: l('Kraamplan', 'Stall plan', 'Standplan', 'مخطط الأكشاك'),
  evidence: l('Bewijs', 'Evidence', 'Beweise', 'الأدلة'),
  hint: l('Bekijk een hint', 'Show a hint', 'Hinweis anzeigen', 'اعرض تلميحًا'),
  wrong: l('Nog niet. Vergelijk het plan met het bewijs.', 'Not yet. Compare the plan with the evidence.', 'Noch nicht. Vergleiche den Plan mit den Beweisen.', 'ليس بعد. قارن المخطط بالأدلة.'),
  check: l('Controleer antwoord', 'Check answer', 'Antwort prüfen', 'تحقّق من الإجابة'),
  error: l('Controle niet mogelijk. Probeer opnieuw via HTTPS of localhost.', 'Unable to check. Retry on HTTPS or localhost.', 'Prüfung nicht möglich. Nutze HTTPS oder localhost.', 'تعذّر التحقق. استخدم HTTPS أو localhost.'),
  storage: l('Voortgang blijft alleen in dit tabblad.', 'Progress stays in this tab only.', 'Fortschritt bleibt nur in diesem Tab.', 'يُحفظ التقدم في علامة التبويب الحالية فقط.'),
  end: l('De bel klinkt weer!', 'The bell rings again!', 'Die Glocke klingt wieder!', 'عاد الجرس يرنّ!'),
  reveal: l('In de gevoerde broodmand ligt de bel. De bakker redde haar uit de regen en liet het plan achter voor de marktmeester. Je geeft de bel terug. Eén slag en het plein komt tot leven.',
    'The bell rests in the lined bread basket. The baker saved it from the rain and left the plan for the market keeper. You return it. One chime brings the square to life.',
    'Die Glocke liegt im gepolsterten Brotkorb. Der Bäcker hat sie vor dem Regen gerettet und den Plan für die Marktleitung hinterlassen. Ein Schlag und der Platz erwacht.',
    'الجرس في سلة الخبز المبطنة. أنقذه الخباز من المطر وترك المخطط لمسؤول السوق. تعيد الجرس، وبرنّة واحدة تدبّ الحياة في الساحة.'),
  choices: [l('Bloemen', 'Flowers', 'Blumen', 'الزهور'), l('Brood', 'Bread', 'Brot', 'الخبز'), l('Kaas', 'Cheese', 'Käse', 'الجبن')],
};

export const puzzles = [
  {
    title: l('Het gescheurde plan', 'The torn plan', 'Der zerrissene Plan', 'المخطط الممزّق'),
    map: l('Vak 1: S · vak 2: T · vak 3: K · vak 4: I', 'Spot 1: S · spot 2: T · spot 3: K · spot 4: I', 'Feld 1: S · Feld 2: T · Feld 3: K · Feld 4: I', 'المكان ١: S، المكان ٢: T، المكان ٣: K، المكان ٤: I'),
    evidence: l('De marktmeester begon bij vak 3 en liep in oplopende volgorde. Na 4 kwam 1. Noteer elk vak één keer.', 'The keeper started at spot 3 and counted upwards. After 4 came 1. Read each spot once.', 'Die Marktleitung begann bei Feld 3 und zählte aufwärts. Nach 4 kam 1. Lies jedes Feld einmal.', 'بدأ المسؤول من المكان ٣ ثم تابع بالترتيب التصاعدي. بعد ٤ عاد إلى ١. اقرأ كل مكان مرة واحدة.'),
    question: l('Welke vier letters vormen het wachtwoord?', 'What four letters make the password?', 'Welche vier Buchstaben bilden das Passwort?', 'ما أحرف كلمة السر اللاتينية الأربعة؟'),
    hint: l('Lees de letters bij 3, 4, 1, 2.', 'Read the letters at 3, 4, 1, 2.', 'Lies die Buchstaben bei 3, 4, 1, 2.', 'اقرأ الأحرف بالترتيب: ٣ ثم ٤ ثم ١ ثم ٢.'),
  },
  {
    title: l('Het slot op de kist', 'The chest lock', 'Das Truhenschloss', 'قفل الصندوق'),
    map: l('Prijslijst: drie peren kosten 9. Eén peer en één appel kosten 8. Twee pruimen kosten 4.', 'Prices: three pears cost 9. One pear and one apple cost 8. Two plums cost 4.', 'Preisliste: Drei Birnen kosten 9. Eine Birne und ein Apfel kosten 8. Zwei Pflaumen kosten 4.', 'الأسعار: ثلاث حبات إجاص ثمنها ٩. إجاصة وتفاحة ثمنهما ٨. حبتا برقوق ثمنهما ٤.'),
    evidence: l('Vier wieltjes, elk met één stuk fruit. Van links naar rechts: appel, pruim, peer, appel.', 'Four wheels show one fruit each. Left to right: apple, plum, pear, apple.', 'Vier Räder mit je einer Frucht. Von links: Apfel, Pflaume, Birne, Apfel.', 'أربع عجلات على كل منها ثمرة واحدة. من اليسار إلى اليمين: تفاحة، برقوقة، إجاصة، تفاحة.'),
    question: l('Welke vier cijfers openen het slot?', 'Which four digits open the lock?', 'Welche vier Ziffern öffnen das Schloss?', 'ما رمز القفل المكوّن من أربعة أرقام؟'),
    hint: l('Een peer kost 3. Trek dat af van 8 voor één appel.', 'A pear costs 3. Subtract that from 8 to get one apple.', 'Eine Birne kostet 3. Ziehe das von 8 ab, um den Apfelpreis zu erhalten.', 'ثمن الإجاصة ٣. اطرحه من ٨ لمعرفة ثمن التفاحة.'),
  },
  {
    title: l('De droge schuilplaats', 'The dry hiding place', 'Das trockene Versteck', 'المخبأ الجاف'),
    map: l('Bloemen: blauw zeil, naast de pomp. Brood: rood zeil, naast de pomp. Kaas: rood zeil, naast de poort.',
      'Flowers: blue cover by the pump. Bread: red cover by the pump. Cheese: red cover by the gate.',
      'Blumen: blaue Plane an der Pumpe. Brot: rote Plane an der Pumpe. Käse: rote Plane am Tor.',
      'الزهور: غطاء أزرق قرب المضخة. الخبز: غطاء أحمر قرب المضخة. الجبن: غطاء أحمر قرب البوابة.'),
    evidence: l('In de kist zitten twee briefjes. Noor: “Ik hoorde de bel bij de pomp.” Sam: “Ik zag hem onder een rood zeil verdwijnen.” Beiden spreken de waarheid.',
      'Two notes inside the chest. Noor: “I heard the bell by the pump.” Sam: “I saw it disappear under a red cover.” Both are telling the truth.',
      'Zwei Zettel in der Truhe. Noor: „Ich hörte die Glocke an der Pumpe.“ Sam: „Sie verschwand unter einer roten Plane.“ Beide sagen die Wahrheit.',
      'ورقتان في الصندوق. نور: «سمعت الجرس قرب المضخة». سام: «رأيته يختفي تحت غطاء أحمر». كلاهما صادق.'),
    question: l('Bij welke kraam ligt de bel?', 'Which stall has the bell?', 'An welchem Stand liegt die Glocke?', 'في أي كشك يوجد الجرس؟'),
    hint: l('Zoek één kraam die bij beide briefjes past.', 'Find the stall that matches both notes.', 'Welcher Stand passt zu beiden Zetteln?', 'ابحث عن الكشك الذي يطابق الورقتين معًا.'),
  },
];

export const duo = {
  title: l('Samen op twee toestellen', 'Play on two devices', 'Auf zwei Geräten spielen', 'العبا على جهازين'),
  info: l('Online proef, maximaal 45 minuten. Open dit spel op twee toestellen. Deel de eenmalige code alleen met je medespeler. Bespreek de aanwijzingen hardop. Een serverherstart beëindigt het duo.',
    'Online trial, up to 45 minutes. Open this game on both devices. Share the one-use code only with your teammate. Discuss clues aloud. A server restart ends the session.',
    'Online-Test, max. 45 Minuten. Öffnet das Spiel auf beiden Geräten. Gebt den Einmalcode nur an die zweite Person weiter. Besprecht die Hinweise. Ein Serverneustart beendet die Sitzung.',
    'تجربة عبر الإنترنت حتى ٤٥ دقيقة. افتحا اللعبة على الجهازين وشاركا الرمز لمرة واحدة بينكما فقط. ناقشا الأدلة بصوت عالٍ. تنتهي الجلسة عند إعادة تشغيل الخادم.'),
  create: l('Maak een duo', 'Create team', 'Duo erstellen', 'أنشئ فريقًا'),
  join: l('Sluit aan', 'Join team', 'Beitreten', 'انضم للفريق'),
  code: l('Eenmalige code', 'One-use code', 'Einmalcode', 'رمز لمرة واحدة'),
  close: l('Beëindig voor beiden', 'End for both', 'Für beide beenden', 'أنه الجلسة لكليكما'),
  wait: l('Wacht op de tweede speler.', 'Waiting for the second player.', 'Warte auf die zweite Person.', 'بانتظار اللاعب الثاني.'),
  lost: l('Geen verbinding. Het duo is gepauzeerd tot de verbinding terug is.', 'Disconnected. Team play is paused until you reconnect.', 'Keine Verbindung. Das Duo pausiert bis zur Rückkehr des Netzes.', 'انقطع الاتصال. يتوقف اللعب الثنائي حتى عودة الاتصال.'),
  invalid: l('Code ongeldig, gebruikt of sessie beëindigd.', 'Invalid or used code, or session ended.', 'Code ungültig, verbraucht oder Sitzung beendet.', 'الرمز غير صالح أو مستخدم أو انتهت الجلسة.'),
  failed: l('Verbinding mislukt. Probeer het later opnieuw.', 'Connection failed. Try again later.', 'Verbindung fehlgeschlagen. Versuche es später erneut.', 'تعذّر الاتصال. حاول لاحقًا.'),
  turn: l('Aan zet', 'To answer', 'Am Zug', 'دور الإجابة'),
  role: l('Jouw rol', 'Your role', 'Deine Rolle', 'دورك'),
};
