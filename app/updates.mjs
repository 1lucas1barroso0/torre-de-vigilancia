// A revisão vem do próprio módulo publicado. Em desenvolvimento não há manifesto.
export function watchUpdates({ready, automatic, beforeReload = () => {}}) {
  const current = new URL(import.meta.url).searchParams.get('v');
  if (!current) return async () => true;
  let pending, next, loading = false, printing = false;
  const panel = document.createElement('aside');
  panel.className = 'release-notice';
  panel.setAttribute('role','status');
  const label = document.createElement('span');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Atualizar agora';
  panel.append(label,button);
  const canReload = () => !printing && !document.hidden && !document.querySelector('dialog[open]') && ready();
  function display() {
    if (!next) return;
    const safe = canReload();
    label.textContent = safe ? 'Nova versão disponível. Atualize antes de imprimir.' :
      'Nova versão disponível. Conclua a ação e confira se os dados foram salvos antes de atualizar.';
    button.disabled = !safe;
    if (!panel.isConnected) document.body.append(panel);
  }
  function reload() {
    if (!canReload() || !navigator.onLine) {
      display();
      if (!navigator.onLine) label.textContent = 'Reconecte para atualizar.';
      return;
    }
    if (loading) return;
    loading = true;
    beforeReload();
    const url = new URL(location.href);
    url.searchParams.set('atualizar',next);
    location.replace(url.href);
  }
  button.onclick = reload;
  async function check() {
    if (loading) return false;
    if (pending) return pending;
    pending = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(()=>controller.abort(),3500);
      try {
        const result = await fetch('/revision.json?t='+Date.now(),{cache:'no-store',signal:controller.signal});
        if (!result.ok) return;
        const {revision} = await result.json();
        if (!/^[a-f0-9]{16}$/.test(revision)) return;
        next = revision === current ? null : revision;
        if (!next) panel.remove();
      } catch {
        // Uma falha de rede não deve apagar a ficha nem provocar recargas.
      } finally {
        clearTimeout(timeout);
      }
    })().then(()=>{
      if (!next) return true;
      const requested = new URL(location.href).searchParams.get('atualizar');
      if (next !== requested && canReload() && automatic() &&
          !document.activeElement?.matches('input,textarea,select,[contenteditable]')) reload();
      else display();
      return false;
    }).finally(()=>{ pending = null; });
    return pending;
  }
  const visibleCheck = () => { if (!document.hidden) void check(); };
  for (const event of ['pageshow','focus','online']) window.addEventListener(event,visibleCheck);
  document.addEventListener('visibilitychange',visibleCheck);
  window.addEventListener('beforeprint',()=>{printing=true;});
  window.addEventListener('afterprint',()=>{printing=false;visibleCheck();});
  document.addEventListener('close',display,true);
  document.addEventListener('input',()=>{if(next) queueMicrotask(display);});
  setInterval(visibleCheck,30000);
  visibleCheck();
  return check;
}
