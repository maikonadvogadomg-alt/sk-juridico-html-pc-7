/* 🔗 Ponte com quem abriu o AI Studio (Caça-Bug, jurídico…) — 04/12
   Fala a mesma "língua" do Meu Chat: avisa {labChatPronto:true} quando abre e recebe
   {labMsg:{texto, juntar}} para pôr o texto na caixa. Também recebe {aisTexto:'...'}. */
(function () {
  'use strict';
  if (window.parent === window) return;
  function colar(texto, juntar) {
    const inp = document.getElementById('userInput'); if (!inp || !texto) return;
    inp.value = juntar && inp.value.trim() ? inp.value + '\n\n' + texto : texto;
    try { MODULE_UI.autoResize(inp); } catch (e) {}
    inp.focus();
    try { MODULE_UI.toast('📎 Texto chegou na caixa (~' + Math.ceil(texto.length / 4).toLocaleString('pt-BR') + ' tokens). Confira e toque em enviar.', 'success'); } catch (e) {}
  }
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.labMsg) colar(e.data.labMsg.texto, e.data.labMsg.juntar);
    else if (typeof e.data.aisTexto === 'string') colar(e.data.aisTexto, true);
  });
  const avisar = () => { try { window.parent.postMessage({ labChatPronto: true, aisPronto: true }, location.origin); } catch (e) {} };
  if (document.readyState === 'complete') avisar(); else window.addEventListener('load', avisar);
})();

/* 🔑 04/12: dentro do jurídico, o chat usa AS MESMAS CHAVES do ⚙️ Config do jurídico (não precisa colar duas vezes).
   Só preenche o que estiver vazio aqui; nada é apagado. */
(function () {
  'use strict';
  function puxar() {
    let J; try { J = window.parent !== window && window.parent.J; } catch (e) { J = null; }
    if (!J || !J.ia || !J.ia.cfg) return;
    if (typeof STATE === 'undefined' || !STATE.settings) return setTimeout(puxar, 300);
    const c = J.ia.cfg(), k = STATE.settings.keys = STATE.settings.keys || {};
    const mapa = { gemini: c.chave, groq: c.groqChave, anthropic: c.clChave, openrouter: c.orChave, openai: c.oaChave, monica: c.moChave, perplexity: c.ppChave };
    let n = 0;
    for (const [p, v] of Object.entries(mapa)) if (v && !k[p]) { k[p] = v; n++; }
    if (n) { try { MODULE_Storage.save(); } catch (e) {} try { MODULE_UI.toast('🔑 Usei ' + n + ' chave(s) do ⚙️ Config do jurídico.', 'success'); } catch (e) {} }
  }
  if (document.readyState === 'complete') setTimeout(puxar, 600); else window.addEventListener('load', () => setTimeout(puxar, 600));
})();
