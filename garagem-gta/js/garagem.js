// Garagem: CRUD de veículos com busca, filtro e ordenação.
iniciar();
const form = $('form-veiculo'), lista = $('lista-veiculos'), busca = $('busca'), fClasse = $('f-classe'), ordem = $('ordem');
opcoes(form.elements.classe, Object.keys(CLASSES), 'Selecione…');
opcoes(fClasse, Object.keys(CLASSES), 'Todas');

const regras = {
  nome: v => v.length < 2 ? 'Informe o nome do veículo.' : null,
  classe: v => v ? null : 'Escolha a classe.',
  placa: v => /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/i.test(v) ? null : 'Placa inválida. Exemplo: LSC1A01.',
  preco: v => num(v) && +v >= 1000 ? null : 'Preço mínimo: $1,000.'
};

function render() {
  const builds = DB.ler(KEYS.builds), t = busca.value.toLowerCase();
  const itens = DB.ler(KEYS.veic).filter(v => `${v.nome} ${v.placa}`.toLowerCase().includes(t) && (!fClasse.value || v.classe === fClasse.value));
  const [campo, dir] = ordem.value.split(':');
  itens.sort((a, b) => (typeof a[campo] === 'number' ? a[campo] - b[campo] : a[campo].localeCompare(b[campo])) * (dir === 'desc' ? -1 : 1));
  $('contagem').textContent = `(${itens.length})`;
  lista.innerHTML = itens.length ? itens.map(v => {
    const b = builds.find(b => b.id === v.buildId), n = builds.filter(b => b.veiculoId === v.id).length;
    return `<article class="card"><div class="palco">${carroSVG(b)}</div>
      <h3>${esc(v.nome)}</h3><span class="placa">${esc(v.placa)}</span>
      <p>${v.classe}, ${potencia(v.classe, b)} cv</p>
      <p>${b ? esc(b.nome) + ' aplicado' : 'Original de fábrica'}, ${n} visual(is) salvo(s)</p>
      <p class="grana">${usd(v.preco)}</p>
      <div class="acoes"><a class="btn" href="oficina.html?v=${v.id}">Personalizar</a>
      <button class="sec" data-acao="editar" data-id="${v.id}">Editar</button>
      <button class="perigo" data-acao="vender" data-id="${v.id}">Vender</button></div></article>`;
  }).join('') : '<p class="vazio">Nenhum veículo encontrado. Compre um novo ou ajuste os filtros.</p>';
}

function limpar() {
  form.reset(); form.elements.vid.value = ''; form.elements.preco.disabled = false; limparErros(form);
  $('t-form').textContent = 'Comprar veículo';
}

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!validar(form, regras)) return;
  const d = Object.fromEntries(new FormData(form)), veiculos = DB.ler(KEYS.veic);
  const placa = d.placa.trim().toUpperCase().replace('-', ''), atual = veiculos.find(v => v.id === d.vid);
  if (veiculos.some(v => v.placa === placa && v.id !== d.vid)) {
    form.querySelector('[data-erro="placa"]').textContent = 'Já existe um veículo com essa placa.'; return;
  }
  const preco = atual ? atual.preco : +d.preco; // o preço pago não muda na edição
  if (!atual && preco > saldo()) { toast('Dinheiro insuficiente para esta compra.'); return; }
  const v = { id: atual ? atual.id : DB.id(), nome: d.nome.trim(), classe: d.classe, placa, preco, buildId: atual ? atual.buildId : '' };
  if (atual) veiculos[veiculos.indexOf(atual)] = v; else { veiculos.push(v); mover(-preco, `Compra: ${v.nome}`); }
  DB.salvar(KEYS.veic, veiculos);
  toast(atual ? 'Veículo atualizado.' : 'Veículo comprado!');
  limpar(); render();
});

lista.addEventListener('click', e => {
  const btn = e.target.closest('button[data-acao]');
  if (!btn) return;
  const veiculos = DB.ler(KEYS.veic), v = veiculos.find(v => v.id === btn.dataset.id);
  if (btn.dataset.acao === 'editar') {
    ['nome', 'classe', 'placa', 'preco'].forEach(k => form.elements[k].value = v[k]);
    form.elements.vid.value = v.id; form.elements.preco.disabled = true; limparErros(form);
    $('t-form').textContent = 'Editar veículo';
    form.scrollIntoView({ behavior: 'smooth' });
  } else if (confirm(`Vender ${v.nome} por ${usd(v.preco / 2)}? Os visuais salvos dele serão apagados.`)) {
    DB.salvar(KEYS.veic, veiculos.filter(x => x.id !== v.id));
    DB.salvar(KEYS.builds, DB.ler(KEYS.builds).filter(b => b.veiculoId !== v.id));
    mover(v.preco / 2, `Venda: ${v.nome}`);
    toast('Veículo vendido.'); render();
  }
});

[busca, fClasse, ordem].forEach(el => el.addEventListener('input', render));
$('btn-cancelar').addEventListener('click', limpar);
render();
