/* =========================================================================
   SK CONTA — conta.js (05/12) · o "motor" do login e do banco (Neon)
   - Entrar / criar conta com e-mail e senha (Neon Auth).
   - Falar com as tabelas pelo Data API (cada pessoa só vê as linhas dela).
   - Trancar as chaves com a SUA senha (AES-GCM): nem quem abrir o banco consegue ler.
   Este arquivo é igual para todos os apps (Cofre, AI Studio, Caça-Bug…).
   ========================================================================= */
(function () {
  'use strict';
  const LS = 'sk_conta';
  const ler = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
  const gravar = (d) => { try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) {} };
  const semBarra = (u) => String(u || '').trim().replace(/\/+$/, '');
  function cfg() {
    const emb = window.SK_CONTA_CFG || {}, loc = ler().cfg || {};
    return { auth: semBarra(emb.auth || loc.auth), dados: semBarra(emb.dados || loc.dados), embutido: !!(emb.auth && emb.dados) };
  }
  const configurado = () => { const c = cfg(); return !!(c.auth && c.dados); };
  function salvarCfg(auth, dados) { const d = ler(); d.cfg = { auth: semBarra(auth), dados: semBarra(dados) }; gravar(d); }

  function erroLegivel(st, txt) {
    const t = String(txt || '');
    if (st === 401 && /expired|JWT/i.test(t)) return 'A sessão venceu. Entre de novo.';
    if (/INVALID_EMAIL_OR_PASSWORD|invalid email or password|Invalid password/i.test(t)) return 'E-mail ou senha errados.';
    if (/USER_ALREADY_EXISTS|already exists/i.test(t)) return 'Já existe conta com esse e-mail. Toque em Entrar.';
    if (/PASSWORD_TOO_SHORT|too short/i.test(t)) return 'A senha é curta demais (use pelo menos 8 letras/números).';
    if (/origin|ORIGIN|trusted/i.test(t)) return 'O Neon não reconheceu este endereço. No Neon → Auth → Settings, ponha este endereço em "Trusted domains".';
    if (/relation .* does not exist|PGRST205|schema cache/i.test(t)) return 'As tabelas ainda não existem (ou o Data API não atualizou). Rode o SQL e toque em "Refresh schema cache" no Neon.';
    if (/permission denied|42501|row-level security/i.test(t)) return 'O banco recusou (permissão). Confira se rodou o SQL inteiro (as regras de cada dono).';
    return 'O banco respondeu ' + st + (t ? ': ' + t.slice(0, 160) : '');
  }
  async function pedir(url, init) {
    let r; try { r = await fetch(url, init); } catch (e) { throw new Error('Sem conexão com o banco (internet ou endereço errado).'); }
    return r;
  }

  // ── login ──
  async function auth(caminho, corpo) {
    const c = cfg(), s = ler();
    const h = { 'Content-Type': 'application/json' }; if (s.sessao) h.Authorization = 'Bearer ' + s.sessao;
    const r = await pedir(c.auth + caminho, { method: corpo ? 'POST' : 'GET', credentials: 'include', headers: h, body: corpo ? JSON.stringify(corpo) : undefined });
    const tx = await r.clone().text();
    if (!r.ok) throw new Error(erroLegivel(r.status, tx));
    let j = null; try { j = tx ? JSON.parse(tx) : null; } catch (e) {}
    return { r, j };
  }
  function guardarSessao(r, j) {
    const s = ler();
    const tk = r.headers.get('set-auth-token') || (j && (j.token || (j.session && j.session.token)));
    if (tk) s.sessao = tk;
    const u = j && (j.user || (j.session && j.session.user)); if (u) s.usuario = { id: u.id, email: u.email, nome: u.name || '' };
    gravar(s);
  }
  async function pegarJwt() {
    const { r, j } = await auth('/get-session');
    const jwt = r.headers.get('set-auth-jwt') || (j && j.jwt);
    if (!j || !(j.user || j.session)) throw new Error('Não está logado.');
    guardarSessao(r, j);
    if (!jwt) throw new Error('O Neon não mandou a chave de acesso (JWT). Confira se o Data API está com "Use Neon Auth" ligado.');
    const s = ler(); s.jwt = jwt; try { s.jwtExp = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000; } catch (e) { s.jwtExp = Date.now() + 10 * 60000; } gravar(s);
    return jwt;
  }
  async function jwt() { const s = ler(); if (s.jwt && s.jwtExp && Date.now() < s.jwtExp - 60000) return s.jwt; return pegarJwt(); }
  async function criarConta(email, senha) {
    const { r, j } = await auth('/sign-up/email', { email: email.trim().toLowerCase(), password: senha, name: email.split('@')[0] });
    guardarSessao(r, j); await prepararTranca(email, senha); await pegarJwt().catch(() => {}); return usuario();
  }
  async function entrar(email, senha) {
    const { r, j } = await auth('/sign-in/email', { email: email.trim().toLowerCase(), password: senha });
    guardarSessao(r, j); await prepararTranca(email, senha); await pegarJwt(); return usuario();
  }
  async function sair() { try { await auth('/sign-out', {}); } catch (e) {} const s = ler(); delete s.sessao; delete s.jwt; delete s.jwtExp; delete s.usuario; gravar(s); await apagarTranca(); }
  const usuario = () => ler().usuario || null;

  // ── tabelas (Data API, estilo PostgREST) ──
  async function api(metodo, tabela, consulta, corpo, prefer) {
    const c = cfg();
    const fazer = async (tk) => pedir(c.dados + '/' + tabela + (consulta ? '?' + consulta : ''), { method: metodo, headers: Object.assign({ Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, prefer ? { Prefer: prefer } : {}), body: corpo ? JSON.stringify(corpo) : undefined });
    let r = await fazer(await jwt());
    if (r.status === 401) { const s = ler(); delete s.jwt; gravar(s); r = await fazer(await pegarJwt()); }
    const tx = await r.text();
    if (!r.ok) throw new Error(erroLegivel(r.status, tx));
    return tx ? JSON.parse(tx) : null;
  }
  const listar = (t, q) => api('GET', t, q || 'select=*&order=id.desc');
  const inserir = (t, linha) => api('POST', t, '', linha, 'return=representation');
  const guardar = (t, linha, conflito) => api('POST', t, 'on_conflict=' + conflito, Object.assign({}, linha, { atualizado: new Date().toISOString() }), 'resolution=merge-duplicates,return=representation');
  const atualizar = (t, id, campos) => api('PATCH', t, 'id=eq.' + encodeURIComponent(id), Object.assign({}, campos, { atualizado: new Date().toISOString() }), 'return=representation');
  const apagar = (t, id) => api('DELETE', t, 'id=eq.' + encodeURIComponent(id));

  // ── 🔒 tranca das chaves (com a sua senha) ──
  const DB = 'sk-conta-tranca';
  const idb = () => new Promise((ok, erro) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
  async function prepararTranca(email, senha) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
    const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode('sk-cofre:' + email.trim().toLowerCase()), iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    try { const db = await idb(); await new Promise((ok) => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').put(chave, 'tranca'); t.oncomplete = ok; t.onerror = ok; }); } catch (e) {}
    window.__skTranca = chave;
  }
  async function tranca() {
    if (window.__skTranca) return window.__skTranca;
    try { const db = await idb(); window.__skTranca = await new Promise((ok) => { const g = db.transaction('k').objectStore('k').get('tranca'); g.onsuccess = () => ok(g.result || null); g.onerror = () => ok(null); }); } catch (e) {}
    if (!window.__skTranca) throw new Error('Para abrir as chaves trancadas, entre de novo com a senha.');
    return window.__skTranca;
  }
  async function apagarTranca() { window.__skTranca = null; try { const db = await idb(); db.transaction('k', 'readwrite').objectStore('k').delete('tranca'); } catch (e) {} }
  const b64 = (u8) => { let s = ''; u8.forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); };
  const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  async function cifrar(texto) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await tranca(), new TextEncoder().encode(texto))); const u = new Uint8Array(12 + ct.length); u.set(iv); u.set(ct, 12); return 'v1:' + b64(u); }
  async function decifrar(t) { const u = deB64(String(t).replace(/^v1:/, '')); const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, await tranca(), u.slice(12)); return new TextDecoder().decode(pt); }

  // atalhos para os apps: as chaves seguem você
  async function chaves() { const l = await listar('sk_chaves', 'select=id,nome,valor_cifrado,atualizado&order=nome.asc'); const out = []; for (const x of l) { let v = null; try { v = await decifrar(x.valor_cifrado); } catch (e) {} out.push({ id: x.id, nome: x.nome, valor: v, atualizado: x.atualizado }); } return out; }
  async function guardarChave(nome, valor) { return guardar('sk_chaves', { nome, valor_cifrado: await cifrar(valor) }, 'owner_id,nome'); }

  window.SKConta = { cfg, configurado, salvarCfg, criarConta, entrar, sair, usuario, jwt, api, listar, inserir, guardar, atualizar, apagar, cifrar, decifrar, chaves, guardarChave, logado: () => !!(ler().sessao || ler().usuario) };
})();
