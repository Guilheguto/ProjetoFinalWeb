// Área do admin: CRUD do catálogo de carros e remoção de jogadores.
iniciar();
const form = $('form-modelo'), lista = $('lista-modelos'), busca = $('busca');
opcoes(form.elements.classe, Object.keys(CLASSES), 'Selecione…');

const regras = {
  nome: v => v.length < 2 ? 'Informe o nome do carro.' : null,
  classe: v => v ? null : 'Escolha a classe.',
  preco: v => num(v) && +v >= 1000 ? null : 'Preço mínimo: $1,000.'
};

function renderUsuarios() {
  const us = DB.ler(KEYS.users).filter(u => u.perfil !== 'admin');
  $('corpo').innerHTML = us.length ? us.map(u => `<tr><td data-label="Jogador">${esc(u.usuario)}</td>
    <td data-label="Ações"><button class="perigo" data-user="${u.id}">Remover</button></td></tr>`).join('')
    : '<tr><td class="vazio" colspan="2">Nenhum jogador cadastrado.</td></tr>';
}

function render() {
  const t = busca.value.toLowerCase();
  const itens = DB.ler(KEYS.modelos).filter(m => `${m.nome} ${m.classe}`.toLowerCase().includes(t)).sort((a, b) => a.nome.localeCompare(b.nome));
  $('contagem').textContent = `(${itens.length})`;
  lista.innerHTML = itens.length ? itens.map(m => `<article class="card"><div class="palco">${carroSVG()}</div>
    <h3>${esc(m.nome)}</h3><p>${m.classe}, ${CLASSES[m.classe]} cv</p><p class="grana">${usd(m.preco)}</p>
    <div class="acoes"><button class="sec" data-acao="editar" data-id="${m.id}">Editar</button>
    <button class="perigo" data-acao="excluir" data-id="${m.id}">Excluir</button></div></article>`).join('')
    : '<p class="vazio">Nenhum carro no catálogo. Cadastre o primeiro acima.</p>';
  renderUsuarios();
}

function limpar() { form.reset(); form.elements.mid.value = ''; limparErros(form); $('t-form').textContent = 'Cadastrar carro'; }

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!validar(form, regras)) return;
  const d = Object.fromEntries(new FormData(form)), modelos = DB.ler(KEYS.modelos), nome = d.nome.trim();
  if (modelos.some(m => m.nome.toLowerCase() === nome.toLowerCase() && m.id !== d.mid)) {
    form.querySelector('[data-erro="nome"]').textContent = 'Já existe um carro com esse nome.'; return;
  }
  const m = { id: d.mid || DB.id(), nome, classe: d.classe, preco: +d.preco }, i = modelos.findIndex(x => x.id === m.id);
  if (i >= 0) modelos[i] = m; else modelos.push(m);
  DB.salvar(KEYS.modelos, modelos);
  toast(i >= 0 ? 'Carro atualizado.' : 'Carro cadastrado no catálogo!');
  limpar(); render();
});

lista.addEventListener('click', e => {
  const btn = e.target.closest('button[data-acao]');
  if (!btn) return;
  const modelos = DB.ler(KEYS.modelos), m = modelos.find(x => x.id === btn.dataset.id);
  if (btn.dataset.acao === 'editar') {
    ['nome', 'classe', 'preco'].forEach(k => form.elements[k].value = m[k]);
    form.elements.mid.value = m.id; limparErros(form); $('t-form').textContent = 'Editar carro';
    form.scrollIntoView({ behavior: 'smooth' });
  } else if (confirm(`Remover ${m.nome} do catálogo? Quem já comprou continua com o carro.`)) {
    DB.salvar(KEYS.modelos, modelos.filter(x => x.id !== m.id));
    toast('Carro removido do catálogo.'); render();
  }
});

$('corpo').addEventListener('click', e => {
  const id = e.target.dataset.user;
  if (!id || !confirm('Remover este jogador e todos os dados dele?')) return;
  DB.salvar(KEYS.users, DB.ler(KEYS.users).filter(u => u.id !== id));
  ['veiculos', 'builds', 'extrato', 'dinheiro'].forEach(k => localStorage.removeItem(`gta_${id}_${k}`));
  toast('Jogador removido.'); renderUsuarios();
});

busca.addEventListener('input', render);
$('btn-cancelar').addEventListener('click', limpar);
render();
