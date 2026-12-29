// Narrow opt-in. No requests, storage, script injection or access to the game engine.
(() => {
  const base = new URL(location.href).searchParams.get('netplay');
  if (!/^https:\/\/cricket07-duos-[a-f0-9]{12}\.[a-z0-9-]+\.workers\.dev\/[a-f0-9]{48}\/$/.test(base)) return;
  const byId = id => document.getElementById(id);
  const list = byId('np-players'), start = byId('np-start'), message = byId('np-lobbymsg');
  const name = byId('np-name'), locationLine = byId('np-colo');
  if (!list || !start || !message || !name || !locationLine) return;

  const help = document.createElement('p');
  help.className = 'small';
  help.textContent = '2v2 test · Host is A. Add [A] or [B] before your name to pick a team, or leave it off for auto.';
  name.after(help);
  const indicator = document.createElement('p');
  indicator.className = 'small';
  list.before(indicator);
  function refresh() {
    if (!locationLine.textContent.endsWith(' - Friends 2v2')) return;
    const names = Array.from(list.querySelectorAll('li .who b'), el => el.textContent);
    const a = names.filter(s => s.startsWith('[A] ')).length;
    const b = names.filter(s => s.startsWith('[B] ')).length;
    const ready = a === 2 && b === 2 && names.length === 4;
    indicator.textContent = 'Team A  '+a+'/2    ·    Team B  '+b+'/2    ·    '+(ready ? (location.hash==='#pairs' ? 'Two team controllers · T to pass' : 'Choose the same teams in game') : 'Waiting for four players');
    start.disabled = !ready;
    start.textContent = ready ? 'Start 2v2 test' : 'Waiting for four players';
    if (message.textContent.startsWith('This is a 1v1 game:')) message.textContent = '';
  }
  new MutationObserver(refresh).observe(list, {childList:true, subtree:true});
  refresh();
})();
