// Dados do jogo, armazenamento (localStorage), dinheiro, prévia SVG e validação.
const KEYS = { veic: 'gta_veiculos', builds: 'gta_builds', extrato: 'gta_extrato', grana: 'gta_dinheiro' };
const CLASSES = { Esportivo: 220, Muscle: 260, Super: 320, Sedan: 160, SUV: 180 }; // potência base (cv)
const OPC = { // [preço, valor visual]
  rodas: { Original: [0, '#9aa0a8'], Esportiva: [8000, '#e8e8e8'], Cromada: [15000, '#cfe9ff'], Dourada: [25000, '#f0b429'] },
  spoiler: { Nenhum: [0], Baixo: [6000], Alto: [12000] },
  neon: { Nenhum: [0, 'transparent'], Rosa: [4000, '#ff2bd6'], Ciano: [4000, '#19e6ff'], Verde: [4000, '#4dff4d'], Roxo: [4000, '#9b5cff'] },
  vidro: { Claro: [0, .25], Fumê: [2000, .6], Preto: [3500, .92] }
};
const MOTOR = [0, 10000, 20000, 35000, 50000], TURBO = 25000, PINTURA = 1500;
const custoBuild = b => PINTURA + OPC.rodas[b.rodas][0] + OPC.spoiler[b.spoiler][0] + OPC.neon[b.neon][0] + OPC.vidro[b.vidro][0] + MOTOR[b.motor] + (b.turbo ? TURBO : 0);
const potencia = (classe, b) => CLASSES[classe] + (b ? b.motor * 45 + (b.turbo ? 70 : 0) : 0);

const DB = {
  ler(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } },
  salvar(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
};
const $ = id => document.getElementById(id);
const usd = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const num = v => v !== '' && !isNaN(v);
const esc = s => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
const saldo = () => Number(localStorage.getItem(KEYS.grana)) || 0;

// Toda entrada ou saída de dinheiro passa por aqui e fica registrada no extrato.
function mover(valor, desc) {
  localStorage.setItem(KEYS.grana, saldo() + valor);
  const ex = DB.ler(KEYS.extrato);
  ex.push({ id: DB.id(), data: new Date().toISOString(), desc, valor });
  DB.salvar(KEYS.extrato, ex);
  atualizarGrana();
}
function atualizarGrana() { const g = $('grana'); if (g) g.textContent = usd(saldo()); }

function opcoes(select, itens, vazio) {
  const atual = select.value;
  select.innerHTML = (vazio ? `<option value="">${vazio}</option>` : '') +
    itens.map(i => { const [v, t] = Array.isArray(i) ? i : [i, i]; return `<option value="${v}">${esc(t)}</option>`; }).join('');
  if ([...select.options].some(o => o.value === atual)) select.value = atual;
}

function toast(msg) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.classList.add('on');
  setTimeout(() => t.classList.remove('on'), 2400);
}

// regras: campo -> função que devolve a mensagem de erro (ou null se estiver válido)
function validar(form, regras) {
  let ok = true;
  for (const [nome, teste] of Object.entries(regras)) {
    const campo = form.elements[nome], msg = teste(campo.value.trim());
    form.querySelector(`[data-erro="${nome}"]`).textContent = msg || '';
    campo.classList.toggle('invalido', !!msg);
    if (msg) ok = false;
  }
  return ok;
}
function limparErros(form) {
  form.querySelectorAll('[data-erro]').forEach(s => s.textContent = '');
  form.querySelectorAll('.invalido').forEach(c => c.classList.remove('invalido'));
}

// Desenha o carro (vista lateral) a partir das opções escolhidas.
function carroSVG(b = {}) {
  const cor = b.cor || '#8a8f98', rim = OPC.rodas[b.rodas || 'Original'][1],
    neon = OPC.neon[b.neon || 'Nenhum'][1], vid = OPC.vidro[b.vidro || 'Claro'][1];
  const sp = { Baixo: 'M4 66h26v4H4z', Alto: 'M0 46h30v5H0zM12 51h5v20h-5z' }[b.spoiler] || '';
  const jan = 'M106 52l22-18q22-8 58 0l26 18z';
  const roda = x => `<circle cx="${x}" cy="94" r="24" fill="#0b0c0f"/><circle cx="${x}" cy="94" r="19" fill="#161616"/><circle cx="${x}" cy="94" r="12" fill="${rim}"/><circle cx="${x}" cy="94" r="3" fill="#222"/>`;
  return `<svg viewBox="0 0 300 130" role="img" aria-label="Prévia do veículo">
<ellipse cx="150" cy="114" rx="135" ry="6" fill="${neon}" style="filter:blur(5px)"/>
<path d="M14 90l4-20q4-8 32-12l50-6 26-22q24-8 64 0l36 22q50 6 56 22l6 16z" fill="${cor}"/>
<path d="${jan}" fill="#8ec9ea"/><path d="${jan}" fill="#05080c" fill-opacity="${vid}"/>
<path d="M14 90h274v6H14z" fill="#000" opacity=".4"/>
<path d="${sp}" fill="${cor}" stroke="#000" stroke-opacity=".4"/>
<rect x="276" y="72" width="9" height="5" rx="2" fill="#ffe9a8"/><rect x="15" y="74" width="6" height="5" rx="2" fill="#ff3b30"/>
${roda(64)}${roda(236)}</svg>`;
}

function iniciar() {
  const pag = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('nav a').forEach(a => { if (a.getAttribute('href') === pag) a.setAttribute('aria-current', 'page'); });
  if (localStorage.getItem(KEYS.grana) === null) { // primeiro acesso: dados de exemplo
    const v = [['Sultan RS', 'Esportivo', 'LSC1A01', 795000], ['Dominator GTX', 'Muscle', 'VIN2B02', 725000]]
      .map(([nome, classe, placa, preco]) => ({ id: DB.id(), nome, classe, placa, preco, buildId: '' }));
    const b = { id: DB.id(), veiculoId: v[0].id, nome: 'Noite em Vice', cor: '#2a2d6e', rodas: 'Dourada', spoiler: 'Alto', neon: 'Rosa', vidro: 'Preto', motor: 2, turbo: false };
    b.custo = custoBuild(b); v[0].buildId = b.id;
    DB.salvar(KEYS.veic, v); DB.salvar(KEYS.builds, [b]); DB.salvar(KEYS.extrato, []);
    mover(2500000, 'Saldo inicial');
    mover(-v[0].preco, `Compra: ${v[0].nome}`); mover(-v[1].preco, `Compra: ${v[1].nome}`); mover(-b.custo, `Oficina: ${b.nome}`);
  }
  atualizarGrana();
}
