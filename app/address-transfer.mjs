import { canonicalOrigin, legacyOrigin } from './site.mjs';
import { normalizeWorkspace } from './storage.mjs';

const TRANSFER = 'torre-de-vigilancia:migracao:1';

function hasDraftData(draft) {
  return Object.keys(draft?.picks ?? {}).length > 0 ||
    Boolean(draft?.ref || draft?.expansion || (draft?.tier && draft.tier !== 'D'));
}

export function hasWorkspaceData(workspace) {
  return workspace.characters.length > 0 || workspace.bookmarks.length > 0 || workspace.history.length > 0 ||
    workspace.randomScope === 'all' || hasDraftData(workspace.draft) || workspace.editorScenes?.length > 0 || workspace.editorActors?.length > 0 ||
    hasCrisisData(workspace.crisisEdition);
}

const hasCrisisData = (edition) => Boolean(edition && (edition.edition > 1 || edition.pending || edition.log.length));

export function mergeWorkspace(existing, incoming) {
  const previous = normalizeWorkspace(incoming);
  const current = normalizeWorkspace(existing);
  const records = new Map(current.characters.map((sheet) => [sheet.id, sheet]));
  for (const sheet of previous.characters) {
    const own = records.get(sheet.id);
    if (!own || own.updatedAt.localeCompare(sheet.updatedAt) < 0) records.set(sheet.id, sheet);
  }
  const isFresh = !hasWorkspaceData(current);
  return {
    ...current,
    activeId: current.activeId || previous.activeId,
    characters: [...records.values()],
    bookmarks: [...new Set([...current.bookmarks, ...previous.bookmarks])],
    history: [...new Set([...current.history, ...previous.history])].slice(0, 30),
    draft: hasDraftData(current.draft) ? current.draft : previous.draft,
    randomScope: isFresh ? previous.randomScope : current.randomScope,
    crisisEdition: hasCrisisData(current.crisisEdition) ? current.crisisEdition : previous.crisisEdition ?? current.crisisEdition,
    editorScenes: current.editorScenes.length ? current.editorScenes : previous.editorScenes,
    editorActors: [...new Map([...previous.editorActors,...current.editorActors].map(actor=>[actor.id,actor])).values()],
  };
}

export function beginTransfer(workspace, onResult) {
  const uuid = crypto.randomUUID();
  const url = new URL('/fichas', canonicalOrigin);
  url.searchParams.set('transferir', uuid);
  const target = window.open(url.href, '_blank');
  if (!target) {
    onResult('O navegador bloqueou a nova aba. Permita a abertura ou exporte as fichas em JSON.');
    return;
  }
  const handle = (event) => {
    if (event.origin !== canonicalOrigin || event.source !== target) return;
    const { protocol, nonce, stage, saved } = event.data ?? {};
    if (protocol !== TRANSFER || nonce !== uuid) return;
    if (stage === 'ready') {
      target.postMessage({ protocol: TRANSFER, nonce: uuid, stage: 'copy', workspace }, canonicalOrigin);
    }
    if (stage === 'done') {
      cleanup();
      onResult(saved ? 'Dados copiados para a Torre de Vigilância. Você pode continuar na aba nova.' :
        'O endereço novo não conseguiu salvar os dados. A cópia original continua disponível para exportação.');
    }
  };
  const expiration = window.setTimeout(() => {
    cleanup();
    onResult('A nova aba não respondeu. Tente transferir de novo ou exporte as fichas.');
  }, 25000);
  function cleanup() {
    window.clearTimeout(expiration);
    window.removeEventListener('message', handle);
  }
  window.addEventListener('message', handle);
}

export function receiveTransfer(onCopy) {
  const url = new URL(location.href);
  const nonce = url.searchParams.get('transferir');
  if (url.origin !== canonicalOrigin || !nonce || !window.opener) return;
  const from = window.opener;
  const handle = (event) => {
    if (event.origin !== legacyOrigin || event.source !== from) return;
    const message = event.data;
    if (message?.protocol !== TRANSFER || message?.nonce !== nonce || message?.stage !== 'copy') return;
    const saved = onCopy(message.workspace);
    from.postMessage({ protocol: TRANSFER, nonce, stage: 'done', saved }, legacyOrigin);
    url.searchParams.delete('transferir');
    history.replaceState({}, '', url);
    window.removeEventListener('message', handle);
  };
  window.addEventListener('message', handle);
  from.postMessage({ protocol: TRANSFER, nonce, stage: 'ready' }, legacyOrigin);
  window.setTimeout(() => window.removeEventListener('message', handle), 26000);
}
