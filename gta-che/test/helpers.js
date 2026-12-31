import { readFile } from 'node:fs/promises';

const cityUrl = new URL('../data/city.json', import.meta.url);
const archesUrl = new URL('../data/arches.json', import.meta.url);

async function readJson(url) {
  return JSON.parse(await readFile(url, 'utf8'));
}

export async function loadCityData() {
  return structuredClone(await readJson(cityUrl));
}

export async function loadArchData() {
  return structuredClone(await readJson(archesUrl));
}
