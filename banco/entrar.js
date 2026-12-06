/* =========================================================================
   banco/entrar.js — a tela de ENTRAR do projeto (e-mail e senha)
   Feita pelo Mini SK. Precisa de banco/config.js e banco/conta.js antes.
   - Se a pessoa não entrou ainda, aparece a tela de entrar / criar conta.
   - Quando entra, avisa o app com o evento "sk-conta-pronta".
   - Para sair: SKConta.sairETela()  ·  Para abrir a tela: SKConta.telaEntrar()
   ========================================================================= */
(function () {
  'use strict';
  var C = window.SKConta;
  if (!C) { console.warn('[banco] falta o banco/conta.js'); return; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function pronto() { document.dispatchEvent(new CustomEvent('sk-conta-pronta', { detail: C.usuario() })); }

  function tela() {
    if (document.getElementById('skc-entrar')) return;
    var w = document.createElement('div');
    w.id = 'skc-entrar';
    w.innerHTML = '<style>' +
      '#skc-entrar{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:#f4f5f7;color:#1b1d21;font-family:system-ui,sans-serif;overscroll-behavior:none}' +
      '@media (prefers-color-scheme:dark){#skc-entrar{background:#16181c;color:#e8eaed}#skc-entrar .cx{background:#1f2227;border-color:#33373d}#skc-entrar input{background:#16181c;color:#e8eaed;border-color:#3a3f46}}' +
      '#skc-entrar .cx{width:100%;max-width:380px;background:#fff;border:1px solid #d7dbe0;border-radius:14px;padding:18px}' +
      '#skc-entrar h2{margin:0 0 12px;font-size:20px}#skc-entrar label{display:block;margin:10px 0 4px;font-size:14px;opacity:.85}' +
      '#skc-entrar input{width:100%;box-sizing:border-box;font-size:16px;padding:10px;border:1px solid #c5cad1;border-radius:10px;background:#fff;color:inherit}' +
      '#skc-entrar .ln{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}#skc-entrar button{min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid #9aa3ad;background:transparent;color:inherit;font:inherit;cursor:pointer}' +
      '#skc-entrar button.f{background:#1d4ed8;border-color:#1d4ed8;color:#fff}#skc-entrar .msg{margin-top:10px;font-size:14px;min-height:1.2em}#skc-entrar .ruim{color:#c62828}' +
      '</style><div class="cx"><h2>Entrar</h2>' +
      '<label for="skc-email">E-mail</label><input id="skc-email" type="email" autocomplete="username" inputmode="email">' +
      '<label for="skc-senha">Senha</label><input id="skc-senha" type="password" autocomplete="current-password">' +
      '<div class="ln"><button class="f" id="skc-ok">Entrar</button><button id="skc-nova">Criar conta (1ª vez)</button></div>' +
      '<div class="msg" id="skc-msg"></div></div>';
    document.body.appendChild(w);
    var $ = function (i) { return document.getElementById(i); };
    var msg = function (t, ruim) { $('skc-msg').innerHTML = ruim ? '<span class="ruim">⚠ ' + esc(t) + '</span>' : esc(t); };
    function vai(criar) {
      var e = $('skc-email').value.trim(), s = $('skc-senha').value;
      if (!/\S+@\S+\.\S+/.test(e) || s.length < 8) return msg('Escreva o e-mail e uma senha com pelo menos 8 letras/números.', true);
      msg(criar ? 'Criando a conta…' : 'Entrando…');
      (criar ? C.criarConta(e, s) : C.entrar(e, s)).then(function () { w.remove(); pronto(); }, function (er) { msg(er.message, true); });
    }
    $('skc-ok').onclick = function () { vai(false); };
    $('skc-nova').onclick = function () { vai(true); };
    $('skc-senha').onkeydown = function (ev) { if (ev.key === 'Enter') vai(false); };
    setTimeout(function () { try { $('skc-email').focus(); } catch (e) {} }, 50);
  }
  C.telaEntrar = tela;
  C.sairETela = function () { return C.sair().then(tela); };

  function inicio() {
    if (!C.configurado()) { console.warn('[banco] o banco/config.js está vazio: ligue o projeto no Mini SK (🗄 Banco → 🔗 Ligar).'); return; }
    if (C.logado()) pronto(); else tela();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicio); else inicio();
})();
