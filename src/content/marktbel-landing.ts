import type { Localized } from './types';

// Public introduction only. Puzzle data and answer checks belong to /play.
export const bellLandingPath = '/adventures/marktbel';
export const bellLanding = {
  about: {
    nl: 'Over de marktbel', en: 'About the market bell', de: 'Zur Marktglocke', ar: 'عن لغز جرس السوق',
  },
  genre: {
    nl: 'Gratis detectivespel', en: 'Free detective game', de: 'Kostenloses Detektivspiel', ar: 'لعبة تحقيق مجانية',
  },
  description: {
    nl: 'Wie heeft de marktbel van Arnhem opgeborgen? Los thuis drie puzzels op in dit gratis detectivespel. Speel alleen of online met z’n tweeën, zonder account.',
    en: 'Who put away Arnhem’s market bell? Solve three puzzles at home in this free detective game. Play solo or online with a friend, no account needed.',
    de: 'Wer hat die Marktglocke von Arnheim verwahrt? Löse zu Hause drei Rätsel in diesem kostenlosen Detektivspiel. Allein oder online zu zweit, ohne Konto.',
    ar: 'من خبّأ جرس السوق في أرنم؟ حلّ ثلاثة ألغاز من المنزل في لعبة تحقيق مجانية. العب وحدك أو مع صديق عبر الإنترنت، من دون حساب.',
  },
  hook: {
    nl: 'De laatste markt van het jaar gaat bijna open. Op de Korenmarkt in Arnhem ligt een gescheurd kraamplan. Maar waar is de koperen bel?',
    en: 'The last market of the year is about to open. A torn stall plan lies on the Korenmarkt in Arnhem. But where is the brass bell?',
    de: 'Der letzte Markt des Jahres soll gleich beginnen. Auf dem Korenmarkt in Arnheim liegt ein zerrissener Standplan. Aber wo ist die Messingglocke?',
    ar: 'يوشك آخر سوق لهذا العام على الافتتاح. في ساحة كورنماركت بأرنم مخطط ممزّق للأكشاك. لكن أين الجرس النحاسي؟',
  },
  lead: {
    nl: 'Los thuis drie puzzels op in je browser. Je hoeft niet naar Arnhem en hebt geen account, gps of camera nodig.',
    en: 'Solve three puzzles at home in your browser. No trip to Arnhem, account, GPS or camera needed.',
    de: 'Löse drei Rätsel zu Hause im Browser. Du brauchst kein Konto, kein GPS und keine Kamera.',
    ar: 'حلّ ثلاثة ألغاز من المنزل في متصفحك. لا حاجة إلى السفر لأرنم أو إنشاء حساب أو استخدام الكاميرا أو تحديد الموقع.',
  },
  play: {
    nl: 'Speel gratis', en: 'Play for free', de: 'Kostenlos spielen', ar: 'العب مجانًا',
  },
  how: {
    nl: 'Zo speel je', en: 'How to play', de: 'So spielst du', ar: 'طريقة اللعب',
  },
  solo: {
    nl: 'Alleen', en: 'Solo', de: 'Allein', ar: 'بمفردك',
  },
  soloText: {
    nl: 'Vergelijk het kraamplan met het bewijs op je scherm. Net als in een escaperoom brengt elk opgelost raadsel je verder. Kom je vast te zitten? Open een hint.',
    en: 'Compare the stall plan with the evidence on your screen. As in an escape room, each puzzle you solve unlocks the next step. Stuck? Open a hint.',
    de: 'Vergleiche den Standplan mit den Beweisen auf deinem Bildschirm. Wie in einem Escape Room bringt dich jedes gelöste Rätsel weiter. Wenn du feststeckst, öffne einen Tipp.',
    ar: 'قارن مخطط الأكشاك بالأدلة على شاشتك. كما في ألعاب غرف الهروب، يفتح كل لغز تحلّه الخطوة التالية. إذا تعثّرت، افتح تلميحًا.',
  },
  duo: {
    nl: 'Samen online', en: 'Two players online', de: 'Online zu zweit', ar: 'مع صديق عبر الإنترنت',
  },
  duoText: {
    nl: 'Open het spel op twee toestellen. Eén van jullie maakt een duo en deelt de eenmalige code met de ander. De één ziet het plan, de ander het bewijs. Vertel elkaar wat je ziet en blijf allebei online.',
    en: 'Open the game on two devices. One player creates a team and shares a one-use code with the other. One of you sees the plan, the other sees the evidence. Talk through what you see and stay online together.',
    de: 'Öffnet das Spiel auf zwei Geräten. Erstellt ein Duo und teilt den Einmalcode nur miteinander. Eine Person sieht den Plan, die andere die Beweise. Erzählt euch, was ihr seht, und bleibt beide online.',
    ar: 'افتحا اللعبة على جهازين. ينشئ أحدكما فريقًا ويشارك رمزًا لمرة واحدة مع الآخر فقط. يرى أحدكما المخطط ويرى الآخر الأدلة. صفا لبعضكما ما تريانه وابقيا متصلين بالإنترنت.',
  },
  offline: {
    nl: 'Solo zonder internet', en: 'Solo offline', de: 'Allein ohne Internet', ar: 'بمفردك دون إنترنت',
  },
  offlineText: {
    nl: 'Open het spel terwijl je online bent en kies ‘{download}’. Wacht tot het spel bevestigt dat de download klaar is. Daarna kun je in dezelfde browser op dat toestel offline spelen.',
    en: 'Open the game while online and choose “{download}”. Wait for the game to confirm the download is ready. Then you can play offline in the same browser on that device.',
    de: 'Öffne das Spiel mit Internetverbindung und wähle „{download}“. Warte, bis das Spiel den Download bestätigt. Danach kannst du im selben Browser auf diesem Gerät offline spielen.',
    ar: 'افتح اللعبة وأنت متصل بالإنترنت واختر «{download}». انتظر حتى تؤكد اللعبة اكتمال التنزيل. بعدها يمكنك اللعب دون إنترنت في المتصفح نفسه على هذا الجهاز.',
  },
  city: {
    nl: 'Meer over Arnhem', en: 'Explore Arnhem', de: 'Mehr über Arnheim', ar: 'اكتشف أرنم',
  },
} satisfies Record<string, Localized>;
