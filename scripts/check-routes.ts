// Local, deterministic and read-only. Uses the same localized stories and
// checkpoint declarations as the game; no answers, account or network needed.
import { allAdventures } from '../src/content/adventures';
import { cities } from '../src/content/cities';
import { bell, puzzles, duo } from '../src/content/marktbel';
import { getPresentation, presentedSlugs } from '../src/content/presentation';
import { routeVersion } from '../src/content/route-version.server';
import { routeLabels, routeNotes, routeStatus } from '../src/content/route-status';
import { locales } from '../src/i18n/config';
import { checkRoutes, checkTextsForPublication } from '../src/lib/admin/route-check';

const issues = [
  ...checkRoutes(allAdventures),
  ...checkTextsForPublication('route-status', { routeLabels, routeNotes }),
  ...checkTextsForPublication('marktbel', { bell, puzzles, duo }),
  ...cities.flatMap(city => checkTextsForPublication('cities/' + city.slug, city)),
  ...presentedSlugs.flatMap(slug => checkTextsForPublication(slug + '/presentation', getPresentation(slug))),
];

console.log('CityQuest routecheck | ' + locales.join(', '));
for (const a of allAdventures) {
  const stops = a.chapters.map(c => c.checkpoint);
  const qr = stops.filter(cp => cp?.verification?.includes('qr')).length;
  const simulated = stops.filter(cp => cp?.simulated).length;
  console.log(a.slug + ' [' + a.status + ']: ' + stops.length + ' stops, ' + qr + ' QR, ' + simulated + ' gesimuleerd');
  console.log('  ' + routeLabels[routeStatus(a)].nl + ' | routeversie: ' + (routeVersion(a) ?? 'onvolledig'));
}
console.log('marktbel: thuiszaak, alleen teksten');
for (const i of issues) console.log('[' + i.level + '] ' + i.slug + ' ' + i.where + ': ' + i.message);
const errors = issues.filter(i => i.level === 'error').length;
console.log('Data: ' + errors + ' fouten, ' + (issues.length - errors) + ' waarschuwingen.');
console.log('Waarschuwing: geen veldcontrole. Test looproute, toegankelijkheid, GPS en QR op locatie vóór vrijgave als wandelroute.');
if (errors) process.exitCode = 1;
