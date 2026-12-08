// Extrato: histórico de tudo o que entrou e saiu do saldo.
iniciar();
const fTipo = $('f-tipo');

function render() {
  const itens = DB.ler(KEYS.extrato).filter(x => !fTipo.value || ((fTipo.value === 'in') === (x.valor > 0))).reverse();
  $('corpo').innerHTML = itens.length ? itens.map(x => `<tr>
    <td data-label="Data">${new Date(x.data).toLocaleString('pt-BR')}</td>
    <td data-label="Descrição">${esc(x.desc)}</td>
    <td data-label="Valor" class="${x.valor > 0 ? 'ganho' : 'gasto'}">${usd(x.valor)}</td></tr>`).join('')
    : '<tr><td class="vazio" colspan="3">Nenhuma movimentação.</td></tr>';
  const soma = fn => itens.filter(fn).reduce((s, x) => s + x.valor, 0);
  $('resumo').textContent = `Entradas: ${usd(soma(x => x.valor > 0))}. Saídas: ${usd(soma(x => x.valor < 0))}.`;
}

fTipo.addEventListener('input', render);
$('btn-reset').addEventListener('click', () => {
  if (!confirm('Apagar tudo e recomeçar com os dados iniciais?')) return;
  [KEYS.veic, KEYS.builds, KEYS.extrato, KEYS.grana].forEach(k => localStorage.removeItem(k));
  location.reload();
});
render();
