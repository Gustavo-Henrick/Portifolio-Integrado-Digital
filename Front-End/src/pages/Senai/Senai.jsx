// ESTUDO: Os imports trazem hooks do React, funções da API, o painel de registros e os estilos.
import { useEffect, useRef, useState } from 'react'
import { deleteSenaiProject, getSenai, getSenaiProject, saveSenai, saveSenaiContent, appendSenaiAttachments } from '../../api/portfolio.js'
import { usePortfolio } from '../../api/usePortfolio.js'
import { imageTypes, readAttachments } from '../../api/attachments.js'
import SubjectPortfolio from './SubjectPortfolio.jsx'
import './Style.css'

// ESTUDO: Cada semestre tem uma lista de matérias. Cada par contém o identificador e o nome exibido.
const subjectsBySemester = {
  1: [
    ['banco-de-dados', 'Banco de Dados'],
    ['front-end', 'Codificação para Front-end'],
    ['back-end', 'Codificação para Back-end'],
    ['sustentabilidade', 'Sustentabilidade nos Processos Industriais'],
    ['industria', 'Introdução à Indústria 4.0'],
    ['introducao', 'Introdução ao Desenvolvimento de Sistemas'],
  ],
  2: [
    ['projeto-integrador', 'Projeto Integrador II'],
    ['testes-front-end', 'Testes de Front-end'],
    ['testes-back-end', 'Testes de Back-end'],
    ['interacao-apis', 'Interação com APIs'],
    ['projeto-back-end', 'Projeto de Back-end'],
    ['desenvolvimento-apis', 'Desenvolvimento de APIs'],
    ['projeto-front-end', 'Projeto de Front-end'],
  ],
}

const semesters = [1, 2]

// ESTUDO: Este componente controla os anexos do projeto que está aberto.
function ProjectAttachments({ project, signedIn, onDelete }) {
  // ESTUDO: Hook useState: devolve o valor atual e uma função set para atualizá-lo. attachments começa como null antes da consulta. Um array vazio significa que a consulta terminou e o projeto não tem anexos.
  const [attachments, setAttachments] = useState(null)
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [version, setVersion] = useState(0)

  // ESTUDO: Hook useEffect: recebe um callback que consulta os anexos ao montar o componente e quando project.id ou version mudam. O callback retornado cancela a requisição quando o cartão fecha ou antes de uma nova consulta.
  useEffect(() => {
    const controller = new AbortController()
    getSenaiProject(project.id, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setAttachments(data.anexos ?? []) },
      (error) => { if (!controller.signal.aborted) setFailure(error.message) },
    )
    return () => controller.abort()
  }, [project.id, version])

  // ESTUDO: Função async e callback de onSubmit: preventDefault evita a navegação padrão do formulário. await espera a leitura e o envio dos arquivos. finally volta busy para false, mesmo se houver erro.
  async function appendFiles(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    setBusy(true)
    setFailure('')
    try {
      const files = await readAttachments(new FormData(form).getAll('anexos'), attachments)
      const saved = await appendSenaiAttachments(project.id, files)
      setAttachments(saved.anexos)
      form.reset()
    } catch (error) {
      setFailure(error.message)
    } finally {
      setBusy(false)
    }
  }

  // ESTUDO: Callback onDelete: é uma função recebida do painel como prop. Depois que a API confirma a exclusão, remove chama esse callback para fechar o cartão e atualizar a lista.
  async function remove() {
    if (busy) return
    setBusy(true)
    setFailure('')
    try {
      await deleteSenaiProject(project.id)
      onDelete()
    } catch (error) {
      setFailure(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="senai-attachments">
      <h5>Anexos</h5>
      {!attachments && !failure && <p role="status">Carregando anexos…</p>}

      {failure && <p role="alert">{failure}</p>}

      {!attachments && failure && (
        <button type="button" className="sesi-edit-button" onClick={() => { setFailure(''); setVersion(version + 1) }}>Tentar novamente</button>
      )}

      {attachments?.length === 0 && <p>Nenhum anexo.</p>}
      {/* ESTUDO: map recebe um callback que retorna o JSX de cada anexo. imageTypes.includes devolve true ou false. O && só renderiza a prévia quando o tipo do arquivo está na lista. */}
      {attachments?.length > 0 && (
        <ul>
          {attachments.map((file, index) => (
            <li key={index}>
              {imageTypes.includes(file.tipo) && (
                <img src={`data:${file.tipo};base64,${file.dados}`} alt={file.nome} />
              )}
              <a href={`data:application/octet-stream;base64,${file.dados}`} download={file.nome}>{file.nome}</a>
            </li>
          ))}
        </ul>
      )}

      {signedIn && attachments && (
        <form className="sesi-form senai-attachment-form" onSubmit={appendFiles}>
          <label>Adicionar imagens e arquivos<input type="file" name="anexos" multiple required disabled={busy} /></label>
          <button type="submit" className="sesi-edit-button" disabled={busy}>Enviar anexos</button>
        </form>
      )}
      
      {signedIn && (confirmDelete ? (
        <div className="senai-delete-confirm">
          <p>Excluir este projeto e seus anexos?</p>
          <button type="button" className="senai-delete-button" disabled={busy} onClick={remove}>Confirmar exclusão</button>
          <button type="button" className="sesi-edit-button" disabled={busy} onClick={() => setConfirmDelete(false)}>Cancelar</button>
        </div>
      ) : (
        <button type="button" className="senai-delete-button" disabled={busy} onClick={() => setConfirmDelete(true)}>Excluir projeto</button>
      ))}
    </div>
  )
}


// ESTUDO: Exibe o resumo da matéria e controla seu formulário de edição.
function LearnedContent({ content, subject, semester, signedIn, ready, onEditingChange, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  // ESTUDO: onEditingChange é um callback recebido por prop. changeEditing atualiza o booleano editing e repassa o mesmo valor ao painel para controlar o botão de atualização manual.
  function changeEditing(value) {
    setEditing(value)
    onEditingChange(value)
    setMessage('')
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const value = new FormData(event.currentTarget).get('conteudo').trim()
    setSaving(true)
    setMessage('')
    try {
      await saveSenaiContent(subject, semester, value)
      changeEditing(false)
      onSaved('Conteúdo salvo.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  // ESTUDO: O ?. evita chamar trim se content for null ou undefined. Se o resumo estiver vazio e o usuário não puder editar, retornar null faz a seção não aparecer.
  if (!content?.trim() && !(signedIn && ready)) return null

  return (
    <section className="senai-learned-content" aria-labelledby={content?.trim() ? 'senai-learned-title' : undefined}>
      {content?.trim() && <h3 id="senai-learned-title">Conteúdo aprendido</h3>}
      {content?.trim() && <p className="senai-learned-text">{content}</p>}
      {signedIn && ready && (
        <button type="button" className="sesi-edit-button" aria-expanded={editing} disabled={saving}
          onClick={() => changeEditing(!editing)}>
          {editing ? 'Cancelar edição' : 'Editar conteúdo'}
        </button>
      )}
      {editing && (
        <form className="sesi-form" onSubmit={submit}>
          <label>Resumo do que aprendeu
            <textarea name="conteudo" rows={5} maxLength={12000} defaultValue={content ?? ''} disabled={saving} />
          </label>
          <button type="submit" className="senai-project-link" disabled={saving}>{saving ? 'Salvando…' : 'Salvar conteúdo'}</button>
        </form>
      )}
      {message && <p role="alert">{message}</p>}
    </section>
  )
}



// ESTUDO: Monta o painel da matéria selecionada com resumo, projetos e registros complementares.
function SenaiProjects({ subject, semester, signedIn }) {
  // ESTUDO: Hook personalizado usePortfolio: recebe getSenai como função de consulta. A desestruturação separa loading, data, error e reload do objeto que o hook devolve.
  const { loading, data, error, reload } = usePortfolio(getSenai, subject, semester)
  // ESTUDO: Hook useRef: a propriedade current aponta para o elemento dialog depois que ele é montado. Já selectedProject é estado, pois seu valor decide quais dados o React mostra dentro da janela.
  const details = useRef(null)
  const [selectedProject, setSelectedProject] = useState(null)
  const [adding, setAdding] = useState(false)
  const [editingContent, setEditingContent] = useState(false)
  const [editingResources, setEditingResources] = useState(false)
  const projects = data?.projetos
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  // ESTUDO: recordSaved é uma função comum usada como callback de onSaved. Os componentes filhos a chamam após salvar. Ela exibe a confirmação e dispara reload para consultar os dados de novo.
  function recordSaved(text) {
    setMessage(text)
    reload()
  }


  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const form = event.currentTarget
    // ESTUDO: FormData reúne os pares nome e valor. O callback de filter mantém os textos, o de map remove espaços nas pontas e Object.fromEntries transforma os pares em um objeto.
    const values = Object.fromEntries(Array.from(new FormData(form)).filter(([, value]) => typeof value === 'string').map(([key, value]) => [key, value.trim()]))
    setSaving(true)
    setMessage('')
    try {
      const anexos = await readAttachments(new FormData(form).getAll('anexos'))
      await saveSenai(subject, semester, { ...values, anexos })
      setAdding(false)
      recordSaved('Projeto salvo.')
    } catch (failure) {
      setMessage(failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <LearnedContent
        content={data?.conteudo}
        subject={subject}
        semester={semester}
        signedIn={signedIn}
        ready={!loading && !error}
        onEditingChange={setEditingContent}
        onSaved={recordSaved}
      />

      {/* ESTUDO: projects?.length evita erro antes da resposta chegar. A comparação > 0 devolve um booleano, e o && só renderiza o título e a grade quando essa comparação é verdadeira. */}
      {projects?.length > 0 && <h3 className="senai-projects-title">Projetos feitos</h3>}
      {loading && <p role="status">Carregando projetos…</p>}
      {error && <p role="alert">{error}</p>}
      {projects?.length > 0 && (
        <ul className="senai-project-grid" aria-label="Projetos feitos">
          {projects.map((project) => (
            <li key={project.id}>
              <button type="button" className="senai-project-card" aria-haspopup="dialog" onClick={() => {
                setSelectedProject(project)
                details.current.showModal()
              }}>
                <span aria-hidden="true" className="senai-card-icon">‹/›</span>
                <span>{project.titulo}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* ESTUDO: O callback de onClick guarda o projeto e chama showModal. Ao fechar, o callback de onClose volta selectedProject para null e retira da tela os detalhes do cartão. */}
      <dialog ref={details} className="senai-project-details" aria-labelledby="senai-details-title"
        onClose={() => setSelectedProject(null)}>
        {selectedProject && (
          <>
            <h4 id="senai-details-title">{selectedProject.titulo}</h4>
            {selectedProject.descricao && <p>{selectedProject.descricao}</p>}
            {selectedProject.conteudo && <p>{selectedProject.conteudo}</p>}
            {!selectedProject.descricao && !selectedProject.conteudo && !selectedProject.link_github && (
              <p>Nenhum detalhe adicionado a este projeto.</p>
            )}
            {selectedProject.link_github?.startsWith('https://github.com/') && (
              <a href={selectedProject.link_github} className="senai-project-link">Ver no GitHub</a>
            )}
            <ProjectAttachments project={selectedProject} signedIn={signedIn} onDelete={() => {
              details.current.close()
              setSelectedProject(null)
              setMessage('Projeto excluído.')
              reload()
            }} />

          </>
        )}
        <form method="dialog">
          <button type="submit" className="sesi-edit-button">Fechar</button>
        </form>
      </dialog>

      <button type="button" className="sesi-edit-button" onClick={reload} disabled={loading || saving || adding || editingContent || editingResources}>Atualizar visualização</button>
      {signedIn && !loading && !error && (
        <button type="button" className="sesi-edit-button" aria-label={adding ? 'Cancelar' : 'Adicionar projeto'} disabled={saving}
          onClick={() => { setAdding(!adding); setMessage('') }}>
          {adding ? 'Cancelar' : 'Adicionar projeto'}
        </button>
      )}
      {/* ESTUDO: signedIn e adding são booleanos. O && exige os dois true para mostrar o formulário. saving desativa o envio enquanto o primeiro salvamento está em andamento. */}
      {signedIn && adding && (
        <form className="sesi-form" onSubmit={submit}>
          <label>Título<input name="titulo" maxLength={120} required /></label>
          <label>Descrição<textarea name="descricao" rows={3} /></label>
          <label>Conteúdo<textarea name="conteudo" rows={4} /></label>
          <label>Imagens e arquivos (até 10, somando 4 MB)<input name="anexos" type="file" multiple /></label>
          <label>Link do GitHub<input name="link_github" type="url" maxLength={512} /></label>
          <button type="submit" className="senai-project-link" disabled={saving}>{saving ? 'Salvando…' : 'Salvar projeto'}</button>
        </form>
      )}
      {/* ESTUDO: Este componente separado cuida de códigos, fotos, vídeos, relatórios, competências e autoavaliação. */}
      <SubjectPortfolio
        data={data?.registros}
        subject={subject}
        semester={semester}
        signedIn={signedIn}
        ready={!loading && !error}
        onEditingChange={setEditingResources}
        onSaved={recordSaved}
      />

      {message && <p role="status">{message}</p>}
    </>
  )
}

// ESTUDO: Comece a leitura aqui. Esta função monta o menu de semestres, o menu de matérias e o painel.
function Senai({ signedIn }) {
  // ESTUDO: Hook useState: o primeiro par guarda o semestre atual e começa com 1. O segundo guarda um objeto com a última matéria escolhida de cada semestre. Os setters pedem ao React que atualize a tela.
  const [semester, setSemester] = useState(1)
  const [selectedBySemester, setSelectedBySemester] = useState({})
  const subjects = subjectsBySemester[semester]
  // ESTUDO: find chama um callback para cada matéria até a comparação === devolver true. Se o resultado for undefined, o ?? usa a primeira matéria. A desestruturação separa o ID e o nome do par escolhido.
  const [subjectId, subject] = subjects.find(([id]) => id === selectedBySemester[semester]) ?? subjects[0]

  return (
    <main className="school-page school-page--senai">
      <header>
        <h1>SENAI</h1>
        <p>Portfólio de projetos e atividades do SENAI</p>
      </header>

      <div className="senai-board">
        <div className="senai-semesters" role="group" aria-label="Semestres">
          {/* ESTUDO: O callback do map cria um botão por semestre. onClick recebe uma função para executar depois do clique. aria-pressed recebe o resultado booleano da comparação semester === option. */}
          {semesters.map((option) => (
            <button
              type="button"
              key={option}
              aria-label={`${option}º semestre`}
              aria-pressed={semester === option}
              aria-controls="senai-project"
              onClick={() => setSemester(option)}
            >
              S{option}
            </button>
          ))}
        </div>

        <aside className="senai-categories" aria-label="Matérias do semestre">
          {/* ESTUDO: setSelectedBySemester recebe um callback com o estado anterior. O ...previous preserva as seleções dos outros semestres e [semester] atualiza só a seleção do semestre atual. */}
          {subjects.map(([id, title]) => (
            <button
              key={id}
              type="button"
              aria-pressed={subjectId === id}
              aria-controls="senai-project"
              onClick={() => setSelectedBySemester((previous) => ({ ...previous, [semester]: id }))}
            >
              {title}
            </button>
          ))}
        </aside>

        <section id="senai-project" className="senai-project" aria-labelledby="senai-project-title">
          <div className="senai-project-heading">
            <h2 id="senai-project-title">{subject}</h2>
          </div>

          {/* ESTUDO: key identifica o painel para o React. Trocar matéria, semestre ou signedIn muda essa chave e monta um novo painel, reiniciando os estados dos formulários e do cartão aberto. */}
          <SenaiProjects key={subjectId + semester + signedIn} subject={subject} semester={semester} signedIn={signedIn} />
        </section>
      </div>
    </main>
  )
}

export default Senai