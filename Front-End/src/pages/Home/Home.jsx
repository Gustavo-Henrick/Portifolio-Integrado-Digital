import { Link } from 'react-router-dom'
import portrait from '../../assets/gustavo.jpeg'
import './Style.css'

const schools = [
  { name: 'SESI', route: '/sesi', icon: 'book' },
  { name: 'SENAI', route: '/senai', icon: 'gear' },
]

function Home() {
  return (
    <main className="home">
      <section className="home-intro" aria-labelledby="home-title">
        <h1 id="home-title">Quem sou eu?</h1>
        <img className="home-portrait" src={portrait} alt="Retrato de Gustavo" width={960} height={1280} />
        <div className="home-bio">
          <p>Olá! Meu nome é Gustavo, sou aluno do 3º ano G do Ensino Médio e faço parte do itinerário formativo de Informática.</p>
          <p>Sou uma pessoa mais introvertida, que procura se dedicar aos assuntos de seu interesse, mas que ainda enfrenta dificuldades nas interações sociais e na comunicação. Buscando melhorar nesse aspecto, decidi retomar a leitura do livro <em>Como Fazer Amigos e Influenciar Pessoas</em>, que havia começado no ano passado.</p>
          <p>Tenho interesse pela área de tecnologia e espero construir uma carreira em Informática, utilizando os conhecimentos adquiridos durante minha formação. Além disso, desejo desenvolver minhas habilidades sociais, aprendendo a me expressar melhor e a trabalhar com outras pessoas.</p>
          <p>Sou grato aos professores que contribuíram para minha trajetória e espero continuar evoluindo tanto pessoal quanto profissionalmente.</p>
        </div>
      </section>

      <section className="school-links" aria-label="Portfólios por escola">
        {schools.map(({ name, route, icon }) => (
          <Link className={`school-link school-link--${icon}`} to={route} key={name}>
            <svg className="school-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {icon === 'book' ? (
                <path d="M12 6c-3-3-7-3-10-2v15c4-1 7-.5 10 2 3-2.5 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15" />
              ) : (
                <>
                  <path d="M9.5 2h5l.6 2.8 2 .9 2.4-1.4 2.5 4.3-2.1 1.9v2.9l2.1 1.9-2.5 4.3-2.4-1.4-2 .9-.6 2.9h-5l-.6-2.9-2-.9-2.4 1.4L2 15.3l2.1-1.9v-2.9L2 8.6l2.5-4.3 2.4 1.4 2-.9Z" />
                  <circle cx="12" cy="12" r="3.4" />
                </>
              )}
            </svg>
            <span>
              <strong>{name}</strong>
              <span>Projetos e atividades do {name}</span>
            </span>
            <span className="school-open" aria-hidden="true">›</span>
          </Link>
        ))}
      </section>
    </main>
  )
}

export default Home