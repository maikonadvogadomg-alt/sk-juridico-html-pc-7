# 🗄 Banco deste projeto (Neon)

Feito pelo Mini SK. O projeto abre já ligado: só pede **e-mail e senha**.
Cada pessoa só vê as próprias linhas (o banco garante isso sozinho).

## Arquivos
- `config.js` — os 2 endereços públicos (Auth e Data API).
- `conta.js` — o motor: entrar, sair, ler e gravar nas tabelas.
- `entrar.js` — a tela de entrar / criar conta.
- `tabelas.json` e `tabelas.sql` — o desenho das tabelas.

## Tabelas
Toda tabela já tem: `id`, `owner_id` (o dono, automático), `criado`, `atualizado`.

- **clientes** — Clientes
  - `nome` (texto, obrigatório)
  - `cpf` (texto)
  - `telefone` (texto)
  - `email` (texto)
  - `endereco` (texto)
  - `anotacoes` (texto)
- **processos** — Processos
  - `numero` (texto, obrigatório, não repete)
  - `cliente` (texto)
  - `vara` (texto)
  - `assunto` (texto)
  - `situacao` (texto)
  - `proximo_prazo` (data)
  - `anotacoes` (texto)
- **prazos** — Prazos
  - `processo` (texto)
  - `oque` (texto, obrigatório)
  - `data_limite` (data, obrigatório)
  - `feito` (sim/não)

## Para a IA (como usar no código)
```js
// espere a pessoa entrar:
document.addEventListener('sk-conta-pronta', async (e) => {
  const quem = e.detail;                                   // { id, email }
  const linhas = await SKConta.listar('TABELA', 'select=*&order=id.desc');
});
await SKConta.inserir('TABELA', { campo: 'valor' });         // cria (o dono entra sozinho)
await SKConta.atualizar('TABELA', id, { campo: 'novo' });     // muda
await SKConta.apagar('TABELA', id);                            // apaga (peça confirmação na tela)
await SKConta.guardar('TABELA', linha, 'owner_id,CAMPO_UNICO'); // cria ou atualiza
SKConta.usuario();  SKConta.sairETela();  SKConta.telaEntrar();
// chaves trancadas com a senha da pessoa:
await SKConta.guardarChave('Gemini', '...');  const ks = await SKConta.chaves();
```
Filtros no `listar` são do estilo PostgREST: `select=*&campo=eq.valor&order=criado.desc&limit=50`.

## Regras
- **Nunca** ponha o endereço `postgresql://` (tem a senha) no projeto.
- Tabela nova ou campo novo: mude pelo Mini SK (🗄 Banco → 🔗 Ligar) — ele acrescenta sem apagar nada.
- No Neon → Auth → Settings → **Trusted domains**, ponha o endereço onde o app abre (ex.: `https://SEU-USUARIO.github.io`; no APK, `https://localhost`).
