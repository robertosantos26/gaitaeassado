import Image from "next/image";
import ReservarButton from "@/components/ReservarButton";
import { site } from "@/lib/site";

export default function Home() {
  return (
    <>
      <header className="topo">
        <a href="#inicio" className="marca" aria-label={site.nome}>
          <Image src="/images/logo.jpg" alt="" width={44} height={44} priority />
          <span>{site.nome}</span>
        </a>
        <nav aria-label="Seções">
          <a href="#historia">História</a>
          <a href="#funciona">Como funciona</a>
          <a href="#visite">Visite</a>
        </nav>
        <ReservarButton className="btn btn-brasa btn-pequeno">Reservar mesa</ReservarButton>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="hero-texto">
            <h1>{site.chamada}</h1>
            <p>{site.subchamada}</p>
            <div className="hero-acoes">
              <ReservarButton className="btn btn-brasa">Reservar mesa</ReservarButton>
              <a href="#historia" className="btn btn-contorno">Conheça a casa</a>
            </div>
          </div>
          <div className="hero-foto">
            <Image src="/images/gaucho-costela.webp" alt="Assador gaúcho cuidando de costelas no fogo de chão"
              fill priority sizes="(max-width: 900px) 100vw, 45vw" />
          </div>
        </section>

        <section className="historia" id="historia">
          <div className="historia-corpo">
            <h2>O fogo faz o trabalho. A gente cuida do tempo.</h2>
            <p>
              No Gaita e Assado, a carne vai ao fogo de chão e assa devagar, do jeito gaúcho de
              sempre: costelas espetadas, brasa viva e paciência. Nada de pressa na grelha, porque o
              ponto certo não se apressa.
            </p>
            <p>
              A casa é de comida honesta e mesa farta. Quando a carne está pronta, ela vem do
              fogo direto para a sua mesa, cortada na hora, ainda quente.
            </p>
          </div>
          <div className="historia-fotos">
            <Image src="/images/cordeiro-fogo-de-chao.webp" alt="Cordeiro inteiro assado no fogo de chão ao lado do assador"
              width={1920} height={1536} sizes="(max-width: 900px) 100vw, 50vw" />
          </div>
        </section>

        <section className="pilares" aria-label="O que você encontra">
          <article>
            <h3>Fogo de chão</h3>
            <p>Costelas e peças inteiras assadas por horas, ao lado da brasa.</p>
          </article>
          <article>
            <h3>Rodízio à mesa</h3>
            <p>Os espetos passam pela sua mesa e a carne é cortada na sua frente.</p>
          </article>
          <article>
            <h3>Atendimento de casa</h3>
            <p>Garçons que conhecem cada corte e cuidam da mesa do começo ao fim.</p>
          </article>
        </section>

        <section className="galeria" aria-label="Galeria">
          <Image src="/images/espetos-abacaxi.jpg" alt="Costelas na grelha com abacaxis assando ao redor"
            width={546} height={366} sizes="(max-width: 900px) 100vw, 50vw" />
          <Image src="/images/costela-grelha.jpg" alt="Costela na grelha vertical sobre a brasa"
            width={399} height={501} sizes="(max-width: 900px) 100vw, 30vw" />
        </section>

        <section className="funciona" id="funciona">
          <h2>Da reserva à mesa</h2>
          <ol>
            <li>
              <h3>Reserve online</h3>
              <p>Escolha o dia, diga quantos adultos e crianças virão e informe suas observações.</p>
            </li>
            <li>
              <h3>Guarde seu código</h3>
              <p>Você recebe o código da reserva e salva a confirmação no seu WhatsApp.</p>
            </li>
            <li>
              <h3>Chegue e sente</h3>
              <p>Apresente o código na recepção. Sua mesa estará esperando.</p>
            </li>
            <li>
              <h3>Aproveite o rodízio</h3>
              <p>Bebidas e carnes chegam até você. No fim, a conta sai numa única comanda.</p>
            </li>
          </ol>
          <ReservarButton className="btn btn-brasa">Reservar mesa</ReservarButton>
        </section>

        <section className="visite" id="visite">
          <div>
            <h2>Venha nos visitar</h2>
            <p className="visite-end">{site.endereco}</p>
          </div>
          <dl>
            {site.horarios.map((h) => (
              <div key={h.dia}>
                <dt>{h.dia}</dt>
                <dd>{h.horas}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="rodape">
        <span>© {new Date().getFullYear()} {site.nome}</span>
        {site.instagram && <a href={site.instagram} target="_blank" rel="noreferrer">Instagram</a>}
      </footer>
    </>
  );
}
