// ESTUDO: Os imports trazem estado do React, funções da API, leitura de imagens e estilos.
import { useState } from 'react'
import { deleteSesiActivity, getSesi, saveSesi } from '../../api/portfolio.js'
import { usePortfolio } from '../../api/usePortfolio.js'
import { imageTypes, readAttachments } from '../../api/attachments.js'
import './style.css'

// ESTUDO: Cada par guarda o identificador usado na seleção e o nome que aparece no botão.
const areas = [
  ['matematica', 'Matemática'],
  ['natureza', 'Ciências da Natureza'],
  ['humanas', 'Ciências Humanas'],
  ['linguagens', 'Linguagens'],
]

const periods = [1, 2, 3, 4]

// ESTUDO: quarterly e repeatable são opções booleanas. quarterly habilita a escolha de bimestre e repeatable faz a seção exibir uma lista de trabalhos em vez de um único conjunto de respostas.
const sections = [
  {
    id: 'identificacao', title: 'Quem Sou Eu?',
    fields: [
      ['nome', 'Nome', 'text'],
      ['serie', 'Série', 'text'],
      ['itinerario', 'Itinerário formativo', 'text'],
      ['turma', 'Turma', 'text'],
      ['expectativas', 'Expectativas e objetivos pessoais'],
    ],
  },
  {
    id: 'fundamentos', title: 'Fundamentos Teóricos', quarterly: true,
    fields: [['resumo', 'Resumo das teorias, conceitos e metodologias estudados']],
  },
  {
    id: 'participacao', title: 'Participação em Sala de Aula', quarterly: true,
    fields: [
      ['atividades', 'Discussões, atividades e temas das aulas'],
      ['destaque', 'Atividade, exemplo ou discussão que ajudou no aprendizado'],
      ['pratica', 'Um conceito aprendido e como aplicá-lo no cotidiano'],
      ['engajamento', 'Autoavaliação do engajamento nas aulas'],
    ],
  },
  {
    id: 'projetos', title: 'Projetos e Trabalhos Desenvolvidos', quarterly: true, repeatable: true,
    fields: [
      ['titulo', 'Título da atividade', 'text'],
      ['descricao', 'Descrição do trabalho, da pesquisa ou da atividade prática'],
      ['evidencia', 'Link para evidência visual ou material produzido', 'url'],
    ],
  },
  {
    id: 'reflexao', title: 'Reflexão Crítica',
    fields: [
      ['aprendizado', 'O que aprendi com as experiências acadêmicas?'],
      ['aplicacao', 'Como posso aplicar esse conhecimento na vida real?'],
      ['melhorias', 'Em que pontos ainda preciso melhorar?'],
      ['desafios', 'Como os desafios fortaleceram minha resiliência e minha capacidade de resolver problemas?'],
    ],
  },
  {
    id: 'conexoes', title: 'Conexões Interdisciplinares',
    fields: [['relacoes', 'Como os conteúdos se relacionam com outras disciplinas ou áreas?']],
  },
  {
    id: 'vida', title: 'Aprendizados da Escola para a Vida?',
    fields: [
      ['experiencias', 'Como as experiências na escola influenciaram minha forma de pensar e agir?'],
      ['habilidades', 'Quais habilidades vou levar para a vida pessoal e profissional?'],
      ['convivencia', 'Como os desafios da escola me prepararam para conviver com outras pessoas e resolver problemas?'],
    ],
  },
  {
    id: 'autoavaliacao', title: 'Autoavaliação',
    fields: [
      ['evolucao', 'Como evoluí ao longo do ano?'],
      ['desafio', 'Qual foi meu maior desafio e como lidei com ele?'],
      ['meta', 'O que quero melhorar a partir de agora?'],
    ],
  },
]

// ESTUDO: Lê registros antigos do navegador. Se não houver um valor válido, retorna null.
function readStored(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

// ESTUDO: Este painel mostra e edita os dados da matéria, seção e período recebidos.
function SesiEntry({ section, storageKey, signedIn, areaName, period }) {
  // ESTUDO: Hook personalizado usePortfolio: recebe getSesi como função de consulta e usa a matéria, a seção e o período para buscar os dados. A desestruturação separa loading, data, error e reload.
  const { loading, data, error, reload } = usePortfolio(getSesi, areaName, section.id, period)
  const [localRecord] = useState(() => readStored(storageKey))
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  // ESTUDO: O operador ?? usa localRecord apenas quando data é null ou undefined. Assim, um array vazio devolvido pela API continua significando que a seção está vazia.
  const saved = data ?? localRecord
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState('')
  // ESTUDO: repeatable e Array.isArray(saved) são verificações booleanas. A expressão ternária usa a lista quando ambas passam. Nas seções de texto, filter chama um callback para manter os campos preenchidos.
  const projects = section.repeatable && Array.isArray(saved) ? saved : []
  const values = section.repeatable ? [] : section.fields.filter(([id]) => saved?.[id])

  // ESTUDO: removeActivity é uma função async. O botão de confirmação chama a função passando o ID do trabalho. await espera a exclusão, e reload solicita a lista atualizada.
  async function removeActivity(id) {
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      await deleteSesiActivity(id)
      setDeletingId(null)
      setMessage('Atividade excluída.')
      reload()
    } catch (failure) {
      setMessage(failure.message)
    } finally {
      setSaving(false)
    }
  }



  // ESTUDO: submit é o callback de onSubmit. preventDefault impede a navegação padrão e event.currentTarget aponta para o formulário. FormData lê os campos pelo atributo name.
  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(Array.from(form).filter(([, value]) => typeof value === 'string')
      .map(([key, value]) => [key, value.trim()]))
    setSaving(true)
    setMessage('')
    try {
      // ESTUDO: Nos trabalhos, confere o formato das imagens e prepara os arquivos antes de enviar o registro.
      if (section.repeatable) {
        const files = form.getAll('imagens').filter((file) => file.name)
        if (files.some((file) => !imageTypes.includes(file.type))) {
          throw new Error('Use imagens PNG, JPEG, GIF, WebP ou AVIF.')
        }
        values.imagens = await readAttachments(files)
      }
      // ESTUDO: await espera saveSesi. No sucesso, setEditing(false) fecha o formulário e reload atualiza o painel. O catch mostra o erro e finally libera o botão de salvar.
      await saveSesi(areaName, section.id, period, values)
      setEditing(false)
      setMessage('Registro salvo.')
      reload()
    } catch (failure) {
      setMessage(failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {loading && <p role="status">Carregando registros…</p>}
      {error && <p role="alert">{error}</p>}
      {saved?.capitulos?.length > 0 && (
        <ul className="sesi-activities">
          {saved.capitulos.map((chapter) => (
            <li key={chapter.id}><h3>{chapter.titulo}</h3><p>{chapter.conteudo}</p></li>
          ))}
        </ul>
      )}
      {signedIn && !loading && !error && (
        <div className="sesi-editor-actions">
          <button
            type="button"
            className="sesi-edit-button"
            aria-label={editing ? 'Cancelar edição' : 'Editar registro'}
            title={editing ? 'Cancelar edição' : 'Editar registro'}
            aria-expanded={editing}
            disabled={saving}
            onClick={() => {
              setEditing(!editing)
              setMessage('')
            }}
          >
            {editing ? 'Cancelar edição' : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 5 4 4M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19l-5 1Z" />
              </svg>
            )}
          </button>
        </div>
      )}

      {/* ESTUDO: Os trabalhos podem mostrar título, descrição, imagens e links de evidência. */}
      {projects.length > 0 && (
        <ul className="sesi-activities">
          {projects.map((project, index) => (
            <li key={project.id ?? index}>
              <h3>{project.titulo}</h3>
              {project.descricao && <p>{project.descricao}</p>}
              {project.imagens?.length > 0 && (
                <ul className="sesi-evidence-gallery" aria-label="Imagens de evidência">
                  {project.imagens.filter((image) => imageTypes.includes(image.tipo)).map((image, index) => (
                    <li key={index}>
                      <img src={`data:${image.tipo};base64,${image.dados}`} alt={image.nome} loading="lazy" />
                    </li>
                  ))}
                </ul>
              )}
              {(project.evidencias ?? [project.evidencia]).filter((url) => /^https?:\/\//i.test(url)).map((url, index) => (
                <a key={index} href={url}>Abrir evidência {index + 1} de {project.titulo}</a>
              ))}
              {/* ESTUDO: signedIn e project.id controlam a exibição do botão. O ternário compara deletingId com o ID deste trabalho para escolher entre mostrar o botão Excluir ou a confirmação. */}
              {signedIn && project.id && (deletingId === project.id ? (
                <div className="sesi-activity-actions">
                  <p>Excluir esta atividade e suas imagens?</p>
                  <button type="button" className="senai-delete-button" disabled={saving}
                    onClick={() => removeActivity(project.id)}>Confirmar exclusão</button>
                  <button type="button" className="sesi-edit-button" disabled={saving}
                    onClick={() => setDeletingId(null)}>Cancelar</button>
                </div>
              ) : (
                <div className="sesi-activity-actions">
                  <button type="button" className="senai-delete-button" disabled={saving || editing}
                    aria-label={`Excluir atividade: ${project.titulo}`} onClick={() => setDeletingId(project.id)}>
                    Excluir atividade
                  </button>
                </div>
              ))}

            </li>
          ))}
        </ul>
      )}

      {values.length > 0 && (
        <dl className="sesi-record">
          {values.map(([id, label]) => (
            <div key={id}>
              <dt>{label}</dt>
              <dd>{saved[id]}</dd>
            </div>
          ))}
        </dl>
      )}

      {!loading && !error && projects.length === 0 && values.length === 0 && !saved?.capitulos?.length && <p>Nenhum registro nesta seção.</p>}

      {/* ESTUDO: signedIn e editing são booleanos. O && só monta o formulário quando ambos são true. saving desativa o botão de envio até a operação terminar. */}
      {signedIn && editing && (
        <form
          className="sesi-form"
          onSubmit={submit}
          onChange={() => setMessage('')}
        >
          {section.fields.map(([id, label, type]) => (
            <label key={id}>
              {label}
              {type ? (
                <input
                  name={id}
                  type={type}
                  defaultValue={section.repeatable ? '' : (saved?.[id] ?? '')}
                  required={id === 'titulo'}
                  maxLength={type === 'url' ? 2048 : ['serie', 'turma'].includes(id) ? 80 : 120}
                />
              ) : (
                <textarea name={id} defaultValue={saved?.[id] ?? ''} rows={4} maxLength={5000} />
              )}
            </label>
          ))}

          {section.repeatable && (
            <label>Imagens de evidência (até 10, somando 4 MB)
              <input type="file" name="imagens" accept={imageTypes.join(',')} multiple disabled={saving} />
            </label>
          )}
          <button type="submit" className="sesi-action" disabled={saving}>{saving ? 'Salvando…' : 'Salvar registro'}</button>

        </form>
      )}
      {message && <p role="status">{message}</p>}
      <button type="button" className="sesi-edit-button" onClick={reload} disabled={loading || saving || editing}>Atualizar visualização</button>
    </>
  )
}

// ESTUDO: Exibe, em um painel recolhível, os registros locais criados antes da organização por matéria.
function PreviousRecords({ records }) {
  return (
    <details className="sesi-previous">
      <summary>Registros anteriores à organização por matéria</summary>
      {records.map(({ period, activities, reflection }) => (
        <section key={period} className="sesi-previous-period">
          <h3>{period}º bimestre</h3>
          {activities.length > 0 && (
            <ul className="sesi-activities">
              {activities.map((activity, index) => (
                <li key={index}>
                  <small>{activity.category}</small>
                  <h4>{activity.title}</h4>
                  {activity.description && <p>{activity.description}</p>}
                </li>
              ))}
            </ul>
          )}
          {reflection && <p><strong>Autoavaliação</strong><br />{reflection}</p>}
        </section>
      ))}
    </details>
  )
}

// ESTUDO: Comece aqui. Esta função monta os seletores de matéria, seção e bimestre.
function Sesi({ signedIn }) {
  // ESTUDO: Hook useState: area guarda a matéria, sectionId guarda a seção e period guarda o bimestre. O valor entre parênteses define o estado inicial e cada setter pede uma nova renderização.
  const [area, setArea] = useState(areas[0][0])
  const [sectionId, setSectionId] = useState('fundamentos')
  const [period, setPeriod] = useState(1)
  const [previousRecords] = useState(() => periods.flatMap((number) => {
    const record = readStored(`portfolio.sesi.${number}`)
    return record && (record.activities.length > 0 || record.reflection)
      ? [{ ...record, period: number }]
      : []
  }))

  const section = sections.find(({ id }) => id === sectionId)
  // ESTUDO: A template string monta a chave do registro local. O ternário usa o número do bimestre quando section.quarterly é true e usa anual nas outras seções.
  const storageKey = `portfolio.sesi.area.${area}.${sectionId}.${section.quarterly ? period : 'anual'}`

  return (
    <main className="school-page">
      <header>
        <h1>SESI</h1>
        <p>Portfólio de projetos e atividades do SESI</p>
      </header>

      <div className="sesi-board">
        <div className="sesi-area" role="group" aria-label="Matérias">
          {areas.map(([id, title]) => (
            <button type="button" key={id} aria-pressed={area === id} onClick={() => setArea(id)}>
              {title}
            </button>
          ))}
        </div>


        <div className="sesi-layout">
          <aside className="sesi-sidebar" aria-label="Seções do portfólio">
            <h2>Seções do portfólio</h2>
            {sections.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={sectionId === item.id}
                aria-controls="sesi-content"
                onClick={() => setSectionId(item.id)}
              >
                {item.title}
              </button>
            ))}
          </aside>

          <div className="sesi-content" id="sesi-content">
            {/* ESTUDO: section.quarterly controla se o seletor aparece. O callback do map cria um botão por bimestre; o callback do clique chama setPeriod, e aria-pressed indica a opção selecionada. */}
            {section.quarterly && (
              <div className="sesi-periods" role="group" aria-label="Escolher bimestre">
                {periods.map((option) => (
                  <button
                    type="button"
                    key={option}
                    aria-label={`${option}º bimestre`}
                    aria-pressed={period === option}
                    onClick={() => setPeriod(option)}
                  >B{option}</button>
                ))}
              </div>
            )}

            <section className="sesi-panel" aria-labelledby="sesi-section-title">
              <div className="sesi-section-heading">
                <h2 id="sesi-section-title">{section.title}</h2>
                <span>{section.quarterly ? `${period}º bimestre` : 'Anual'}</span>
              </div>

              {/* ESTUDO: key identifica o painel para o React. Quando muda a matéria, a seção, o período aplicável ou a sessão, o painel é montado de novo e seus estados locais são reiniciados. */}
              <SesiEntry key={storageKey + signedIn} section={section} storageKey={storageKey} signedIn={signedIn} areaName={areas.find(([id]) => id === area)[1]} period={section.quarterly ? period : 1} />
            </section>
          </div>
        </div>

        {previousRecords.length > 0 && <PreviousRecords records={previousRecords} />}
      </div>
    </main>
  )
}

export default Sesi