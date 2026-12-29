// A standalone field tool, deliberately outside Next/public. Do not copy the full
// adventure into this document: players' QR values, coordinates and answers have no role here.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getAdventure } from '../src/content/adventures';
import { routeVersion } from '../src/content/route-version.server';
import { locales } from '../src/i18n/config';

const story = getAdventure('het-duivelshuis');
if (!story) throw Error('Het Duivelshuis-geheim ontbreekt.');
const version = routeVersion(story);
const stops = story.chapters.map(({ checkpoint: cp }) => ({ id: cp.id, name: cp.name }));
if (!version || stops.length !== 8 || new Set(stops.map(s => s.id)).size !== 8 ||
    stops.some(s => !s.id.trim() || locales.some(l => !s.name[l]?.trim()))) {
  throw Error('Onvolledige routeversie of haltes. Controleer het veldboek en de brongegevens.');
}

const data = JSON.stringify({ version, stops }).replace(/</g, '\\u003c');
const template = readFileSync('scripts/arnhem/checklist.html', 'utf8');
const out = resolve('.cityquest-local');
const file = resolve(out, 'CityQuest-Arnhem-checklist.html');
mkdirSync(out, { recursive: true, mode: 0o700 });
writeFileSync(file, template.replace('<!--ROUTE-->', () => data), { mode: 0o600 });
console.log('Open dit privébestand in je browser, ook zonder internet:\n' + pathToFileURL(file));
console.log('Routeversie: ' + version + '\nGeen veldgoedkeuring. Bewaar vóór vertrek een proefnotitie en heropen hetzelfde bestand.');
