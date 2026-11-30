// ESTUDO: Os imports trazem hooks do React, links de navegação, funções de sessão e estilos.
import { useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { login, logout } from '../../api/session.js'
import './Style.css'

// ESTUDO: Props do componente: signedIn indica se existe sessão e checking indica se a sessão está sendo consultada. onSignIn e onSignOut são callbacks enviados pelo App.
function Menu({ signedIn, checking, onSignIn, onSignOut }) {
  // ESTUDO: Hook useRef: dialog.current passa a apontar para o elemento dialog depois que ele é montado. Os callbacks dos botões usam showModal e close para abrir e fechar a janela.
  const dialog = useRef(null)
  // ESTUDO: Hook useState: error é um texto e começa vazio. busy é um booleano e começa false. busy muda para true durante uma requisição e desativa ações para evitar envios repetidos.
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // ESTUDO: signIn é uma função async passada como callback a onSubmit. preventDefault evita a navegação padrão do formulário e FormData lê usuário, e-mail e senha pelo atributo name.
  async function signIn(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true)
    setError('')
    try {
      const user = await login({
        nome: values.get('username'),
        email: values.get('email'),
        senha: values.get('password'),
      })
      form.reset()
      dialog.current.close()
      // ESTUDO: onSignIn é um callback recebido do App. Esta chamada envia o usuário recebido da API para que o componente pai atualize o estado da sessão.
      onSignIn(user)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  // ESTUDO: signOut é o callback do botão Sair. await espera a confirmação da API. Depois, onSignOut avisa o App para atualizar o estado, e finally volta busy para false.
  async function signOut() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await logout()
      onSignOut()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <header className="site-header">
      <Link className="site-brand" to="/">
        <img src={import.meta.env.BASE_URL + 'favicon.svg'} width="32" height="32" alt="" />
        Meu Portfólio
      </Link>
      {/* ESTUDO: NavLink indica a rota ativa. A opção end faz Início ficar ativo apenas na rota /. */}
      <nav className="site-nav" aria-label="Navegação principal">
        <NavLink to="/" end>Início</NavLink>
        <NavLink to="/sesi">SESI</NavLink>
        <NavLink className="nav-senai" to="/senai">SENAI</NavLink>
      </nav>

      {/* ESTUDO: O ternário usa signedIn para escolher entre Sair e Entrar. A expressão checking || busy desativa Entrar se uma checagem ou uma ação ainda estiver em andamento. */}
      {signedIn ? (
        <button className="site-login" type="button" disabled={busy} onClick={signOut}>Sair</button>
      ) : (
        <button className="site-login" type="button" disabled={checking || busy} onClick={() => dialog.current.showModal()}>Entrar</button>
      )}

      {signedIn && error && <p role="alert">{error}</p>}
      {/* ESTUDO: onCancel recebe um callback que bloqueia o fechamento pelo Escape durante o envio. onClose recebe outro callback que limpa os campos e a mensagem de erro após fechar. */}
      <dialog
        ref={dialog}
        className="login-dialog"
        aria-labelledby="login-title"
        onCancel={(event) => { if (busy) event.preventDefault() }}
        onClose={(event) => {
          event.currentTarget.querySelector('form').reset()
          setError('')
        }}
      >
        <h2 id="login-title">Entrar no portfólio</h2>
        {/* ESTUDO: onSubmit recebe a referência signIn, que será executada no envio. onChange recebe uma função que chama setError quando algum campo é alterado. */}
        <form onSubmit={signIn} onChange={() => setError('')}>
          <label>Usuário<input name="username" autoComplete="username" maxLength={120} required /></label>
          <label>E-mail<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label>Senha<input name="password" type="password" autoComplete="current-password" maxLength={256} required /></label>
          {error && <p role="alert">{error}</p>}
          <div className="login-actions">
            <button type="button" disabled={busy} onClick={() => dialog.current.close()}>Cancelar</button>
            <button className="site-login" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
          </div>
        </form>
      </dialog>
    </header>
  )
}

export default Menu
