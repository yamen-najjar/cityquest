import type { Adventure, Localized } from './types';

export type RouteStatus = 'digital' | 'tested' | 'home';
type Route = Pick<Adventure, 'slug' | 'status' | 'chapters' | 'fieldReview'>;

// An editorial sign-off is required. Neither demo pricing, map pins, QR codes,
// a successful data check nor changing "simulated" can grant it. Fail closed if
// stops are missing, have been reordered or are still simulated.
export function routeStatus(a: Route | { slug: string }): RouteStatus {
  if (a.slug === 'marktbel') return 'home';
  if (!('chapters' in a) || !Array.isArray(a.chapters) || a.status !== 'published' || a.fieldReview?.approved !== true) return 'digital';
  const stops = a.fieldReview.stops;
  if (!Array.isArray(stops) || !stops.length || stops.length !== a.chapters.length ||
      new Set(stops).size !== stops.length) return 'digital';
  return a.chapters.every(({ checkpoint }, i) => checkpoint?.simulated === false &&
    typeof stops[i] === 'string' && stops[i].trim() && stops[i] === checkpoint.id) ? 'tested' : 'digital';
}

export const routeLabels: Record<RouteStatus, Localized> = {
  digital: { nl: 'Digitale demo', en: 'Digital demo', de: 'Digitale Demo', ar: 'نسخة تجريبية رقمية' },
  tested: { nl: 'Ter plekke getest', en: 'Tested on site', de: 'Vor Ort getestet', ar: 'تم اختبار المسار ميدانيًا' },
  home: { nl: 'Thuiszaak', en: 'Play at home', de: 'Fall für zu Hause', ar: 'قضية منزلية' },
};

export const routeNotes: Record<RouteStatus, Localized> = {
  digital: {
    nl: 'Speel thuis. De wandelroute is niet ter plekke getest. Gebruik de kaart niet om te navigeren.',
    en: 'Play at home. The walking route has not been tested on site. Do not use the map for navigation.',
    de: 'Spiel zu Hause. Der Fußweg wurde nicht vor Ort getestet. Nutze die Karte nicht zur Navigation.',
    ar: 'العب في المنزل. لم يُختبر مسار المشي ميدانيًا. لا تستخدم الخريطة للتنقل.',
  },
  tested: {
    nl: 'De route is op locatie gelopen en getest. Controleer vóór vertrek de actuele situatie en de toegankelijkheid.',
    en: 'The route was walked and tested on site. Check current conditions and accessibility before setting out.',
    de: 'Die Strecke wurde vor Ort zu Fuß getestet. Prüfe vor dem Start die aktuellen Bedingungen und die Barrierefreiheit.',
    ar: 'جرّبنا المسار سيرًا على الأقدام في الموقع. تحقّق من الظروف الحالية وإمكانية الوصول قبل الانطلاق.',
  },
  home: {
    nl: 'Alle aanwijzingen staan op het scherm. Je hoeft nergens naartoe.',
    en: 'All clues are on screen. No travel needed.',
    de: 'Alle Hinweise stehen auf dem Bildschirm. Du musst nirgendwohin fahren.',
    ar: 'كل الأدلة على الشاشة. لا تحتاج إلى الذهاب إلى أي مكان.',
  },
};
