import type { Locale } from './config';

// Keep the exact, searchable CLI diagnostic under Technical details. Operators
// see the action to take in the selected language, without parsing English text.
const guidance = {
  translation: {
    en: 'Provide the missing or empty translation.',
    nl: 'Vul de ontbrekende of lege vertaling in.',
    de: 'Trage die fehlende oder leere Übersetzung ein.',
    ar: 'أضف الترجمة الناقصة أو الفارغة.',
  },
  coordinates: {
    en: 'Add valid latitude and longitude for this stop.',
    nl: 'Vul geldige coördinaten in voor deze halte.',
    de: 'Gib gültige Koordinaten für diese Station an.',
    ar: 'أدخل إحداثيات صحيحة لهذه المحطة.',
  },
  review: {
    en: 'Check the current route on site again before approving it.',
    nl: 'Controleer de huidige route opnieuw ter plekke vóór goedkeuring.',
    de: 'Prüfe die aktuelle Route vor der Freigabe erneut vor Ort.',
    ar: 'أعد اختبار المسار الحالي ميدانيًا قبل اعتماده.',
  },
  checkpoint: {
    en: 'Add the missing stop or verification method.',
    nl: 'Vul de ontbrekende halte of controlemethode in.',
    de: 'Ergänze die fehlende Station oder Prüfmethode.',
    ar: 'أضف المحطة أو طريقة التحقق الناقصة.',
  },
  duplicateQR: {
    en: 'This QR code is already assigned. Use a unique code.',
    nl: 'Deze QR-code is al in gebruik. Kies een unieke code.',
    de: 'Dieser QR-Code wird bereits verwendet. Verwende einen eindeutigen Code.',
    ar: 'رمز QR هذا مستخدم بالفعل. اختر رمزًا فريدًا.',
  },
  invalidQR: {
    en: 'Enter a QR code with no leading or trailing spaces.',
    nl: 'Voer een QR-code in zonder spaties aan het begin of einde.',
    de: 'Gib einen QR-Code ohne Leerzeichen am Anfang oder Ende ein.',
    ar: 'أدخل رمز QR بلا مسافات في البداية أو النهاية.',
  },
  answer: {
    en: 'Add a valid solution for this question or variant.',
    nl: 'Voeg een geldig antwoord toe voor deze vraag of variant.',
    de: 'Trage eine gültige Lösung für diese Frage oder Variante ein.',
    ar: 'أضف حلًا صالحًا لهذا السؤال أو لهذه النسخة.',
  },
  unknown: {
    en: 'Correct the reference to a missing element.',
    nl: 'Herstel de verwijzing naar het ontbrekende onderdeel.',
    de: 'Korrigiere den Verweis auf das fehlende Element.',
    ar: 'صحح الإشارة إلى العنصر المفقود.',
  },
  duplicate: {
    en: 'Give each chapter a unique ID.',
    nl: 'Geef elk hoofdstuk een unieke ID.',
    de: 'Gib jedem Kapitel eine eindeutige ID.',
    ar: 'أعطِ كل فصل معرّفًا فريدًا.',
  },
  hints: {
    en: 'Give three hints, ending with the solution.',
    nl: 'Geef drie hints met de oplossing als laatste.',
    de: 'Gib drei Tipps, zuletzt die Lösung.',
    ar: 'أضف ثلاثة تلميحات، آخرها الحل.',
  },
  clue: {
    en: 'Add a clue to the journal.',
    nl: 'Voeg een aanwijzing toe aan het logboek.',
    de: 'Ergänze einen Hinweis im Tagebuch.',
    ar: 'أضف دليلًا إلى السجل.',
  },
  options: {
    en: 'Add the required number of choices.',
    nl: 'Vul het vereiste aantal keuzemogelijkheden aan.',
    de: 'Ergänze die nötigen Antwortmöglichkeiten.',
    ar: 'أكمل العدد المطلوب من الخيارات.',
  },
  scene: {
    en: 'Add the missing story scene.',
    nl: 'Voeg de ontbrekende scène toe.',
    de: 'Ergänze die fehlende Szene.',
    ar: 'أضف المشهد الناقص.',
  },
  story: {
    en: 'Make sure the story and endings reflect the team’s choices.',
    nl: 'Laat de keuzes van het team terugkomen in het verhaal en de afloop.',
    de: 'Berücksichtige die Entscheidungen des Teams in Geschichte und Enden.',
    ar: 'اعكس اختيارات الفريق في القصة ونهاياتها.',
  },
  phone: {
    en: 'Include at least six phone messages.',
    nl: 'Voeg minstens zes telefoonberichten toe.',
    de: 'Ergänze mindestens sechs Telefonnachrichten.',
    ar: 'أضف ست رسائل هاتفية على الأقل.',
  },
  board: {
    en: 'Add at least three questions to the evidence board.',
    nl: 'Zet minimaal drie vragen op het bewijsbord.',
    de: 'Ergänze mindestens drei Fragen an der Beweiswand.',
    ar: 'أضف ثلاثة أسئلة على الأقل إلى لوحة الأدلة.',
  },
  artifact: {
    en: 'Add a 3D object to the finale.',
    nl: 'Voeg een 3D-object toe aan de finale.',
    de: 'Ergänze ein 3D-Objekt für das Finale.',
    ar: 'أضف مجسّمًا ثلاثي الأبعاد إلى النهاية.',
  },
  documents: {
    en: 'Include at least two documents.',
    nl: 'Voeg minstens twee documenten toe.',
    de: 'Ergänze mindestens zwei Dokumente.',
    ar: 'أضف وثيقتين على الأقل.',
  },
  pages: {
    en: 'Add a fictional web page.',
    nl: 'Voeg een fictieve webpagina toe.',
    de: 'Ergänze eine fiktive Webseite.',
    ar: 'أضف صفحة ويب خيالية.',
  },
  leads: {
    en: 'Include one lead of each kind.',
    nl: 'Voeg van elk type één spoor toe.',
    de: 'Ergänze für jede Art eine Spur.',
    ar: 'أضف خيطًا من كل نوع.',
  },
  secrets: {
    en: 'Include at least two secrets.',
    nl: 'Voeg minstens twee geheimen toe.',
    de: 'Ergänze mindestens zwei Geheimnisse.',
    ar: 'أضف سرّين على الأقل.',
  },
  junior: {
    en: 'Add a clue for junior mode.',
    nl: 'Voeg een aanwijzing voor de juniorstand toe.',
    de: 'Ergänze einen Hinweis für den Juniormodus.',
    ar: 'أضف تلميحًا لوضع الصغار.',
  },
  letter: {
    en: 'Add the letter that arrives a week later.',
    nl: 'Voeg de brief toe die een week later aankomt.',
    de: 'Ergänze den Brief, der eine Woche später eintrifft.',
    ar: 'أضف الرسالة التي تصل بعد أسبوع.',
  },
  token: {
    en: 'Add the lantern sign for the overarching mystery.',
    nl: 'Voeg het lantaarnteken voor het overkoepelende mysterie toe.',
    de: 'Ergänze das Laternenzeichen für das übergreifende Rätsel.',
    ar: 'أضف رمز الفانوس للغز الرئيسي.',
  },
  dossier: {
    en: 'Add an introduction to the printable dossier.',
    nl: 'Voeg een inleiding toe aan het afdrukbare dossier.',
    de: 'Ergänze eine Einleitung für die druckbare Akte.',
    ar: 'أضف مقدمة للملف القابل للطباعة.',
  },
  variants: {
    en: 'Add a second solution for repeat play.',
    nl: 'Voeg een tweede ontknoping toe voor wie opnieuw speelt.',
    de: 'Ergänze eine alternative Auflösung für weitere Durchgänge.',
    ar: 'أضف نهاية بديلة عند إعادة اللعب.',
  },
  walk: {
    en: 'Add narration for the walk to the stop.',
    nl: 'Voeg een verteltekst toe voor de wandeling naar de halte.',
    de: 'Ergänze einen Erzähltext für den Weg zur Station.',
    ar: 'أضف نصًا سرديًا للطريق إلى المحطة.',
  },
  report: {
    en: 'Include at least five questions in the report.',
    nl: 'Zet minimaal vijf vragen in het verslag.',
    de: 'Ergänze mindestens fünf Fragen im Bericht.',
    ar: 'أضف خمسة أسئلة على الأقل إلى التقرير.',
  },
  pursuit: {
    en: 'Complete the capture scene, recovery puzzle and loss ending.',
    nl: 'Vul de vangstscène, de herstelpuzzel en het einde bij verlies aan.',
    de: 'Ergänze die Fangszene, das Rückholrätsel und das Ende bei einer Niederlage.',
    ar: 'أكمل مشهد الإمساك بالفريق ولغز استعادة الغرض ونهاية الخسارة.',
  },
  voice: {
    en: 'Add a voice message.',
    nl: 'Voeg een spraakbericht toe.',
    de: 'Ergänze eine Sprachnachricht.',
    ar: 'أضف رسالة صوتية.',
  },
  replies: {
    en: 'Add a message the team can reply to.',
    nl: 'Voeg een bericht toe waarop het team kan reageren.',
    de: 'Ergänze eine Nachricht, auf die das Team antworten kann.',
    ar: 'أضف رسالة يمكن للفريق الرد عليها.',
  },
  anonymous: {
    en: 'Include a message from a hidden number.',
    nl: 'Voeg een bericht van een afgeschermd nummer toe.',
    de: 'Ergänze eine Nachricht von einer unterdrückten Nummer.',
    ar: 'أضف رسالة من رقم مخفي.',
  },
  phoneVariant: {
    en: 'Add a new phone clue for this variant.',
    nl: 'Voeg een nieuwe telefonische aanwijzing toe voor deze variant.',
    de: 'Ergänze einen neuen Telefonhinweis für diese Variante.',
    ar: 'أضف دليلًا هاتفيًا جديدًا لهذه النسخة.',
  },
  trust: {
    en: 'Add a reply that changes trust.',
    nl: 'Voeg een reactie toe die het vertrouwen verandert.',
    de: 'Ergänze eine Antwort, die das Vertrauen verändert.',
    ar: 'أضف ردًا يغيّر مستوى الثقة.',
  },
  trustMessage: {
    en: 'Add a message that depends on trust.',
    nl: 'Voeg een bericht toe dat afhankelijk is van vertrouwen.',
    de: 'Ergänze eine Nachricht, die vom Vertrauen abhängt.',
    ar: 'أضف رسالة تعتمد على مستوى الثقة.',
  },
  season: {
    en: 'Include both a Halloween and a winter message.',
    nl: 'Voeg een halloweenbericht en een winterbericht toe.',
    de: 'Ergänze je eine Nachricht für Halloween und den Winter.',
    ar: 'أضف رسالة لعيد الهالوين وأخرى لفصل الشتاء.',
  },
} satisfies Record<string, Record<Locale, string>>;

export type Guidance = keyof typeof guidance;

export function issueGuidance(issue: { action: Guidance }, locale: Locale) {
  return guidance[issue.action][locale];
}
