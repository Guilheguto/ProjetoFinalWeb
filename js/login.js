// Login e cadastro de jogadores. A sessão fica no sessionStorage (some ao fechar a aba).
iniciar();
if (sessao()) location.replace(sessao().perfil === 'admin' ? 'admin.html' : 'index.html');

function entrar(u) {
  sessionStorage.setItem(SESSAO, JSON.stringify({ id: u.id, usuario: u.usuario, perfil: u.perfil }));
  location.href = u.perfil === 'admin' ? 'admin.html' : 'index.html';
}

$('form-login').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (!validar(f, { usuario: v => v ? null : 'Informe o usuário.', senha: v => v ? null : 'Informe a senha.' })) return;
  const u = DB.ler(KEYS.users).find(u => u.usuario === f.usuario.value.trim().toLowerCase() && u.senha === f.senha.value);
  if (!u) { toast('Usuário ou senha incorretos.'); return; }
  entrar(u);
});

$('form-cadastro').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, us = DB.ler(KEYS.users);
  if (!validar(f, {
    usuario: v => !/^[a-z0-9_]{3,15}$/i.test(v) ? 'Use de 3 a 15 letras, números ou _.' : us.some(u => u.usuario === v.toLowerCase()) ? 'Esse usuário já existe.' : null,
    senha: v => v.length < 6 ? 'A senha precisa ter 6 ou mais caracteres.' : null,
    confirma: v => v !== f.senha.value.trim() ? 'As senhas não coincidem.' : null
  })) return;
  const u = { id: DB.id(), usuario: f.usuario.value.trim().toLowerCase(), senha: f.senha.value, perfil: 'jogador' };
  us.push(u); DB.salvar(KEYS.users, us);
  entrar(u);
});
