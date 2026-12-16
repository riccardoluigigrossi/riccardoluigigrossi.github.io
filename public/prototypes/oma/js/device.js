/* iPad mockup host: loads prototype.html in the device screen and keeps
   the screen picker, the URL hash and the full-screen link in sync. */
(function () {
  'use strict';
  const frame = document.getElementById('proto');
  const select = document.getElementById('screenSelect');
  const restart = document.getElementById('restartBtn');
  const full = document.getElementById('fullBtn');

  // deep links carry over: index.html#/chat opens the chat inside the iPad
  const start = /^#\/[\w-]+/.test(location.hash) ? location.hash : '';
  frame.src = 'prototype.html' + start;
  full.href = 'prototype.html' + start;

  const send = (msg) => { try { frame.contentWindow.postMessage(msg, '*'); } catch (e) { /* not ready */ } };

  window.addEventListener('message', (e) => {
    if (e.source !== frame.contentWindow) return;
    const d = e.data || {};
    if (d.type === 'oma:ready' && Array.isArray(d.screens)) {
      select.innerHTML = d.screens
        .map((s, i) => `<option value="${s.id}">${String(i + 1).padStart(2, '0')}  ${s.title}</option>`)
        .join('');
    }
    if (d.type === 'oma:route' && d.id) {
      if ([...select.options].some((o) => o.value === d.id)) select.value = d.id;
      history.replaceState(null, '', '#/' + d.id);
      full.href = 'prototype.html#/' + d.id;
    }
  });

  select.addEventListener('change', () => { send({ type: 'oma:go', id: select.value }); frame.focus(); });
  restart.addEventListener('click', () => { send({ type: 'oma:restart' }); frame.focus(); });

})();
