import { normalizeActor } from './editor-actors.mjs';
import { normalizeSheet, uid } from './entropy.mjs';
import { normalizeCrisisEdition } from './crisis.mjs';
import { normalizeEditorScene } from './editor-scenes.mjs';

const KEY = 'torre-de-vigilancia.v1';
const CRISIS_KEY = 'torre-de-vigilancia.crise.v1';
export const FORMAT = 'torre-de-vigilancia-fichas';

function getBrowserStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readBrowserStorage(key) {
  try {
    return getBrowserStorage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeBrowserStorage(key, value) {
  try {
    const storage = getBrowserStorage();
    if (!storage) return false;
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function normalizeWorkspace(saved) {
  return {
    characters: Array.isArray(saved?.characters) ? saved.characters.map(normalizeSheet) : [],
    activeId: typeof saved?.activeId === 'string' ? saved.activeId : '',
    bookmarks: Array.isArray(saved?.bookmarks) ? saved.bookmarks.filter((value) => typeof value === 'string') : [],
    history: Array.isArray(saved?.history) ? saved.history.filter((value) => typeof value === 'string').slice(0, 30) : [],
    randomScope: saved?.randomScope === 'all' ? 'all' : 'current',
    draft: saved?.draft && typeof saved.draft === 'object' ? saved.draft : {},
    crisisEdition: saved?.crisisEdition ? normalizeCrisisEdition(saved.crisisEdition) : null,
    editorActors: Array.isArray(saved?.editorActors) ? saved.editorActors.map(normalizeActor).filter(({name})=>name) : [],
    editorScenes: Array.isArray(saved?.editorScenes) ? saved.editorScenes.map(normalizeEditorScene).filter(({ title }) => title) : [],
  };
}

export function loadWorkspace() {
  let saved;
  try { saved = JSON.parse(readBrowserStorage(KEY)); } catch { saved = null; }
  return normalizeWorkspace(saved);
}

export const saveWorkspace = (workspace) => writeBrowserStorage(KEY, JSON.stringify(workspace));

export function loadCrisisEdition() {
  let saved;
  try { saved = JSON.parse(readBrowserStorage(CRISIS_KEY)); } catch { saved = null; }
  return normalizeCrisisEdition(saved);
}

export function createBackup(characters, now = new Date()) {
  return JSON.stringify({
    format: FORMAT, version: 1, application: 'Torre de Vigilância',
    exportedAt: now.toISOString(), characters: characters.map(normalizeSheet),
  }, null, 2) + '\n';
}

export function parseBackup(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('O arquivo não é um JSON válido.'); }
  if (!raw || raw.format !== FORMAT || raw.version !== 1 || !Array.isArray(raw.characters) || !raw.characters.length) {
    throw new Error('Escolha um backup de fichas da Torre de Vigilância.');
  }
  if (raw.characters.some((entry) => !entry || typeof entry.name !== 'string' || !entry.id)) {
    throw new Error('O backup contém registros incompletos.');
  }
  if (new Set(raw.characters.map((entry) => entry.id)).size !== raw.characters.length) {
    throw new Error('O backup contém identificadores duplicados.');
  }
  return raw.characters.map((entry) => {
    const now = new Date().toISOString();
    return normalizeSheet({ ...entry, id: uid(), updatedAt: now, createdAt: now });
  });
}
