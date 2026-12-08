// Oficina: personalização com prévia ao vivo e CRUD de "visuais" (builds) de cada veículo.
iniciar();
const form = $('form-build'), f = form.elements, selV = $('sel-veiculo'), lista = $('lista-builds');
for (const k of ['rodas', 'spoiler', 'neon', 'vidro'])
  opcoes(f[k], Object.entries(OPC[k]).map(([n, x]) => [n, `${n} (${usd(x[0])})`]));

const veiculo = () => DB.ler(KEYS.veic).find(v => v.id === selV.value);
const lerForm = () => ({ nome: f.nome.value.trim(), cor: f.cor.value, rodas: f.rodas.value, spoiler: f.spoiler.value,
  neon: f.neon.value, vidro: f.vidro.value, motor: +f.motor.value, turbo: f.turbo.checked });

function aplicar(vid, bid) {
  const vs = DB.ler(KEYS.veic); vs.find(v => v.id === vid).buildId = bid; DB.salvar(KEYS.veic, vs);
}

function previa() {
  const v = veiculo(); if (!v) return;
  const b = lerForm(), cv = potencia(v.classe, b);
  $('palco').innerHTML = carroSVG(b);
  $('cv').textContent = `${cv} cv`; $('barra-cv').style.width = Math.min(100, cv / 5) + '%';
  $('custo-total').textContent = usd(custoBuild(b)); $('motor-n').textContent = `(nível ${b.motor})`;
}

function renderBuilds() {
  const v = veiculo(); if (!v) { lista.innerHTML = ''; return; }
  const itens = DB.ler(KEYS.builds).filter(b => b.veiculoId === v.id);
  lista.innerHTML = itens.length ? itens.map(b => `<article class="card"><div class="palco">${carroSVG(b)}</div>
    <h3>${esc(b.nome)}</h3>${v.buildId === b.id ? '<p class="grana">Aplicado agora</p>' : ''}
    <p>${potencia(v.classe, b)} cv, custou ${usd(b.custo)}</p>
    <div class="acoes"><button data-acao="aplicar" data-id="${b.id}">Aplicar</button>
    <button class="sec" data-acao="editar" data-id="${b.id}">Editar</button>
    <button class="perigo" data-acao="excluir" data-id="${b.id}">Excluir</button></div></article>`).join('')
    : '<p class="vazio">Nenhum visual salvo para este veículo. Monte um acima e salve.</p>';
}

function limpar() {
  form.reset(); f.bid.value = ''; limparErros(form); $('t-form').textContent = 'Novo visual'; previa();
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const v = veiculo();
  if (!v) { toast('Escolha um veículo.'); return; }
  if (!validar(form, { nome: x => x.length < 3 ? 'Dê um nome ao visual (mínimo 3 letras).' : null })) return;
  const b = { ...lerForm(), id: f.bid.value || DB.id(), veiculoId: v.id }; b.custo = custoBuild(b);
  const builds = DB.ler(KEYS.builds), i = builds.findIndex(x => x.id === b.id);
  const delta = b.custo - (i >= 0 ? builds[i].custo : 0); // na edição, paga só a diferença
  if (delta > saldo()) { toast('Dinheiro insuficiente para esta modificação.'); return; }
  if (i >= 0) builds[i] = b; else builds.push(b);
  DB.salvar(KEYS.builds, builds);
  if (delta) mover(-delta, `Oficina: ${b.nome} (${v.nome})`);
  aplicar(v.id, b.id);
  toast('Visual salvo e aplicado!'); limpar(); renderBuilds();
});

lista.addEventListener('click', e => {
  const btn = e.target.closest('button[data-acao]');
  if (!btn) return;
  const builds = DB.ler(KEYS.builds), b = builds.find(x => x.id === btn.dataset.id), v = veiculo();
  if (btn.dataset.acao === 'aplicar') { aplicar(v.id, b.id); toast(`${b.nome} aplicado.`); }
  else if (btn.dataset.acao === 'editar') {
    ['nome', 'cor', 'rodas', 'spoiler', 'neon', 'vidro', 'motor'].forEach(k => f[k].value = b[k]);
    f.turbo.checked = b.turbo; f.bid.value = b.id; limparErros(form); previa();
    $('t-form').textContent = 'Editar visual';
    form.scrollIntoView({ behavior: 'smooth' });
  } else if (confirm(`Excluir o visual "${b.nome}"? O dinheiro gasto não volta.`)) {
    DB.salvar(KEYS.builds, builds.filter(x => x.id !== b.id));
    if (v.buildId === b.id) aplicar(v.id, '');
    toast('Visual excluído.');
  }
  renderBuilds();
});

form.addEventListener('input', previa);
selV.addEventListener('input', () => { limpar(); renderBuilds(); });
$('btn-cancelar').addEventListener('click', limpar);

const veiculos = DB.ler(KEYS.veic);
opcoes(selV, veiculos.map(v => [v.id, `${v.nome} (${v.placa})`]));
const doUrl = new URLSearchParams(location.search).get('v'); // vindo do botão "Personalizar"
if (doUrl && veiculos.some(v => v.id === doUrl)) selV.value = doUrl;
if (!veiculos.length) {
  $('aviso').hidden = false; document.querySelectorAll('select,input,button').forEach(el => el.disabled = true);
}
limpar(); renderBuilds();
