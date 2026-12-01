import Image from "next/image";
import Cabecalho from "@/components/Cabecalho";
import Parallax from "@/components/Parallax";
import Reveal from "@/components/Reveal";
import HeroVideo from "@/components/HeroVideo";
import VideoLoop from "@/components/VideoLoop";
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
            <HeroVideo
              faixas={[
                { src: "/videos/gaita-assado-experiencia.mp4", poster: "/images/gaucho-costela.webp", legenda: "Carne sendo cortada à mesa no Gaita e Assado" },
                { src: "/videos/musicos-ao-vivo.mp4", poster: "/images/musicos-ao-vivo-poster.jpg", legenda: "Músicos tocando música gaúcha ao vivo no Gaita e Assado" },
              ]}
            />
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
                <VideoLoop src="/videos/costela-assando.mp4" poster="/images/costela-assando-poster.jpg"
                  legenda="Costelas assando na grelha vertical ao lado da brasa" />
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
              <Image src="/images/musica-gaucha-ao-vivo.png" alt="Músicos gaúchos tocando violão, bumbo e gaita ao vivo no restaurante" width={589} height={611} sizes="(max-width: 760px) 100vw, 58vw" />
            </figure>
            <figure className="musica-foto musica-foto-musicos">
              <Image src="/images/musicos-gaita-assado.png" alt="Trio de músicos gaúchos com violão e gaitas" width={673} height={1024} sizes="(max-width: 760px) 100vw, 34vw" />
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
          <Reveal className="visite-topo">
            <Image src="/images/logo.jpg" alt={`Logo ${site.nome}`} width={96} height={96} className="visite-logo" />
            <div>
              <span className="musica-selo">VISITE O GAITA E ASSADO</span>
              <h2 className="mask"><span>Venha nos visitar</span></h2>
            </div>
          </Reveal>

          <div className="visite-grade">
            <Reveal className="visite-cards">
              <article className="info-card">
                <h3>Endereço</h3>
                <address>
                  <strong>{site.enderecoLinha1}</strong>
                  <span>{site.enderecoLinha2}</span>
                </address>
                <a className="info-link" href={site.mapa} target="_blank" rel="noreferrer">Abrir no Google Maps ↗</a>
              </article>

              <article className="info-card">
                <h3>Contato</h3>
                <ul className="info-lista">
                  <li>
                    <span>Telefone</span>
                    <a href={`tel:${site.telefoneLink}`}>{site.telefone}</a>
                  </li>
                  <li>
                    <span>WhatsApp</span>
                    <a href={`https://wa.me/${site.telefoneLink.replace("+", "")}`} target="_blank" rel="noreferrer">Chamar no WhatsApp ↗</a>
                  </li>
                  {site.instagram && (
                    <li>
                      <span>Instagram</span>
                      <a href={site.instagram} target="_blank" rel="noreferrer">@gaitaeassado ↗</a>
                    </li>
                  )}
                </ul>
              </article>

              <article className="info-card">
                <h3>Horário de funcionamento</h3>
                <dl className="info-horarios">
                  {site.horarios.map((h) => (
                    <div key={h.dia}>
                      <dt>{h.dia}</dt>
                      <dd>{h.horas}</dd>
                    </div>
                  ))}
                </dl>
              </article>

              <article className="info-card info-card-cta">
                <p>Reserve com antecedência. As vagas de cada dia são limitadas.</p>
                <ReservarButton className="btn btn-brasa">Faça sua reserva</ReservarButton>
              </article>
            </Reveal>

            <Reveal className="visite-mapa" delay={150}>
              <iframe
                title={`Mapa: ${site.nome}`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(site.endereco)}&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="rodape">
        <div className="rodape-marca">
          <Image src="/images/logo.jpg" alt="" width={48} height={48} />
          <div>
            <strong>{site.nome}</strong>
            <span>{site.enderecoLinha1}, {site.enderecoLinha2}</span>
          </div>
        </div>
        <div className="rodape-links">
          <a href={`tel:${site.telefoneLink}`}>{site.telefone}</a>
          {site.instagram && <a href={site.instagram} target="_blank" rel="noreferrer">Instagram ↗</a>}
          <a href={site.mapa} target="_blank" rel="noreferrer">Como chegar ↗</a>
        </div>
        <small>© {new Date().getFullYear()} {site.nome}. Todos os direitos reservados.</small>
      </footer>
    </>
  );
}

