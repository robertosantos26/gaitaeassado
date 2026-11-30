import Image from "next/image";
import Cabecalho from "@/components/Cabecalho";
import Parallax from "@/components/Parallax";
import Reveal from "@/components/Reveal";
import ReservarButton from "@/components/ReservarButton";
import { site } from "@/lib/site";

export default function Home() {
  return (
    <>
      <Cabecalho />

      <main id="inicio">
        <section className="hero">
          <div className="hero-texto">
            <h1 className="mask"><span>{site.chamada}</span></h1>
            <p className="hero-sub">{site.subchamada}</p>
            <div className="hero-acoes">
              <ReservarButton className="btn btn-brasa">Faça sua reserva</ReservarButton>
              <a href="#historia" className="btn btn-contorno">Conheça a casa</a>
            </div>
          </div>
          <div className="hero-foto">
            <Image src="/images/gaucho-costela.webp" alt="Assador gaúcho cuidando de costelas no fogo de chão"
              fill priority sizes="(max-width: 900px) 100vw, 45vw" />
          </div>
        </section>

        <section className="historia" id="historia">
          <Reveal className="historia-corpo">
            <h2 className="mask"><span>Carne boa pede fogo e tempo.</span></h2>
            <p>
              Aqui a costela vai para o fogo de chão e fica o tempo que precisar. Sem atalho e sem
              pressa: espeto fincado, brasa viva e alguém de olho em cada peça.
            </p>
            <p>
              Quando está no ponto, ela vai direto para a sua mesa. O garçom corta na hora, no seu
              prato, ainda soltando fumaça.
            </p>
          </Reveal>
          <div className="colagem">
            <Reveal className="colagem-a">
              <div className="curtina">
                <Image src="/images/costela-grelha.jpg" alt="Costela na grelha vertical sobre a brasa"
                  width={399} height={501} sizes="(max-width: 900px) 55vw, 24vw" />
              </div>
            </Reveal>
            <Reveal className="colagem-b" delay={220}>
              <div className="curtina">
                <Image src="/images/espetos-abacaxi.jpg" alt="Costelas na grelha com abacaxis assando ao redor"
                  width={546} height={366} sizes="(max-width: 900px) 70vw, 32vw" />
              </div>
            </Reveal>
          </div>
        </section>

        <section className="faixa" aria-label="Cordeiro assado no fogo de chão">
          <Parallax speed={0.08}>
            <Image src="/images/cordeiro-fogo-de-chao.webp" alt="Cordeiro inteiro assado no fogo de chão"
              fill sizes="100vw" />
          </Parallax>
          <Reveal className="faixa-texto">
            <p className="mask"><span>Do fogo direto para a sua mesa.</span></p>
          </Reveal>
        </section>

        <section className="musica" id="musica">
          <Reveal className="musica-intro">
            <span className="musica-selo">TRADIÇÃO GAÚCHA AO VIVO</span>
            <h2 className="mask"><span>Uma experiência que se ouve, se vê e se prova.</span></h2>
            <p>Enquanto a carne assa no fogo de chão, a música tradicional gaúcha ao vivo dá o tom do nosso encontro.</p>
          </Reveal>
          <div className="musica-galeria">
            <figure className="musica-foto musica-foto-banda">
              <Image src="/images/musica-gaucha-ao-vivo.png" alt="Músicos gaúchos tocando violão, bumbo e gaita ao vivo no restaurante" width={900} height={900} sizes="(max-width: 760px) 100vw, 58vw" />
              <figcaption>O som da tradição acompanha o almoço.</figcaption>
            </figure>
            <figure className="musica-foto musica-foto-musicos">
              <Image src="/images/musicos-gaita-assado.png" alt="Trio de músicos gaúchos com violão e gaitas" width={900} height={1200} sizes="(max-width: 760px) 100vw, 34vw" />
              <figcaption>Gaita, violão e identidade gaúcha.</figcaption>
            </figure>
          </div>
        </section>

        <section className="linhas" aria-label="O que você encontra">
          <Reveal className="linha-item">
            <h3>No fogo de chão</h3>
            <p>Costelas e peças inteiras assam por horas, espetadas ao lado da brasa.</p>
          </Reveal>
          <Reveal className="linha-item" delay={90}>
            <h3>Cortado à mesa</h3>
            <p>Os espetos passam pelas mesas e o garçom corta a carne na sua frente.</p>
          </Reveal>
          <Reveal className="linha-item" delay={180}>
            <h3>Atendimento de casa</h3>
            <p>Quem atende conhece os cortes e o ponto de cada peça que sai da brasa.</p>
          </Reveal>
        </section>

        <section className="funciona" id="funciona">
          <Reveal>
            <h2 className="mask"><span>Da reserva à mesa</span></h2>
          </Reveal>
          <Reveal className="passos">
            <ol>
              <li>
                <h3>Reserve online</h3>
                <p>Escolha o dia, diga quantos adultos e crianças vão e deixe suas observações.</p>
              </li>
              <li>
                <h3>Guarde o código</h3>
                <p>Você recebe o código da reserva e salva a confirmação no seu WhatsApp.</p>
              </li>
              <li>
                <h3>Chegue e sente</h3>
                <p>Mostre o código na recepção. Sua mesa estará esperando.</p>
              </li>
              <li>
                <h3>Aproveite o rodízio</h3>
                <p>As carnes e as bebidas chegam até você. No fim, a conta sai numa única comanda.</p>
              </li>
            </ol>
          </Reveal>
        </section>

        <section className="visite" id="visite">
          <Reveal className="visite-info">
            <h2 className="mask"><span>Venha nos visitar</span></h2>
            <a className="visite-end" href={site.mapa} target="_blank" rel="noreferrer">{site.endereco}<span>Ver no mapa ↗</span></a>
            <a className="visite-telefone" href={`tel:${site.telefoneLink}`}>{site.telefone}</a>
            <dl>
              {site.horarios.map((h) => (
                <div key={h.dia}>
                  <dt>{h.dia}</dt>
                  <dd>{h.horas}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal className="visite-cta" delay={150}>
            <p>Reserve com antecedência. As vagas de cada dia são limitadas.</p>
            <ReservarButton className="btn btn-brasa btn-grande">Faça sua reserva</ReservarButton>
          </Reveal>
        </section>
      </main>

      <footer className="rodape">
        <span>© {new Date().getFullYear()} {site.nome}</span>
        <div className="rodape-links">
          <a href={`tel:${site.telefoneLink}`}>{site.telefone}</a>
          {site.instagram && <a href={site.instagram} target="_blank" rel="noreferrer">Instagram ↗</a>}
        </div>
      </footer>
    </>
  );
}

