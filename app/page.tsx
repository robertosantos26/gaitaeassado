import Image from "next/image";
import Cabecalho from "@/components/Cabecalho";
import Parallax from "@/components/Parallax";
import Reveal from "@/components/Reveal";
import HeroVideo from "@/components/HeroVideo";
import ReservarButton from "@/components/ReservarButton";
import { site } from "@/lib/site";


export default function Home() {
  return (
    <>
      <Cabecalho />

      <main id="inicio">
        <section className="hero">
          <div className="hero-texto">
            <h1 className="mask"><span className="hero-titulo-conteudo">
              <span className="hero-titulo-primeira">Uma experiência gaúcha,</span>
              <span className="hero-titulo-duplo">
                <span className="hero-titulo-frases"><span>Fogo de chão</span><span>Música ao vivo</span></span>
                <span className="hero-titulo-simbolo" role="img" aria-label="e"><Image src="/images/logo-ampersand.png" alt="" width={108} height={145} /></span>
              </span>
            </span></h1>
            <p className="hero-sub">{site.subchamada}</p>
            <div className="hero-acoes">
              <ReservarButton className="btn btn-brasa">Faça sua reserva</ReservarButton>
              <a href="#historia" className="btn btn-contorno">Conheça a casa</a>
            </div>
          </div>
          <div className="hero-foto">
            <HeroVideo
              desktopSrc="/videos/gaita-assado-home-desktop.mp4"
              faixas={[
                { src: "/videos/gaita-assado-experiencia.mp4", poster: "/images/carne-cortando-poster.jpg", legenda: "Carne sendo cortada à mesa no Gaita e Assado" },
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
          <div className="mosaico">
            <Reveal className="mosaico-item">
              <div className="curtina">
                <Image src="/images/espetos-abacaxi.jpg" alt="Costelas na grelha com abacaxis assando ao redor" width={546} height={366} sizes="(max-width: 900px) 46vw, 24vw" />
              </div>
            </Reveal>
            <Reveal className="mosaico-item" delay={120}>
              <div className="curtina">
                <Image src="/images/costela-grelha.jpg" alt="Costela na grelha vertical sobre a brasa" width={399} height={501} sizes="(max-width: 900px) 46vw, 24vw" />
              </div>
            </Reveal>
            <Reveal className="mosaico-item vertical" delay={200}>
              <div className="curtina">
                <Image src="/images/carnes-espetos.jpg" alt="Espetos de carne assando sobre a brasa" width={630} height={852} sizes="(max-width: 900px) 31vw, 16vw" />
              </div>
            </Reveal>
            <Reveal className="mosaico-item vertical" delay={280}>
              <div className="curtina">
                <Image src="/images/costelas-abacaxi.jpg" alt="Costelas assando no fogo de chão com abacaxis ao redor" width={609} height={837} sizes="(max-width: 900px) 31vw, 16vw" />
              </div>
            </Reveal>
            <Reveal className="mosaico-item vertical" delay={360}>
              <div className="curtina">
                <Image src="/images/cordeiro-corte-mesa.jpg" alt="Garçom cortando o cordeiro assado na mesa do cliente" width={589} height={859} sizes="(max-width: 900px) 31vw, 16vw" />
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

        <section className="experiencia-desktop" aria-labelledby="experiencia-titulo">
          <div className="experiencia-desktop-intro">
            <span className="musica-selo">FOGO, MÚSICA E TRADIÇÃO</span>
            <h2 id="experiencia-titulo">A experiência gaúcha raiz</h2>
            <p>
              Aos sábados, domingos e feriados, recebemos um número limitado de pessoas para um
              encontro ao ar livre, com tudo servido à mesa e música gaúcha ao vivo.
            </p>
            <p className="experiencia-desktop-valores">
              Consulte os valores pelo <a href={`https://wa.me/${site.telefoneLink.replace("+", "")}`} target="_blank" rel="noreferrer">WhatsApp</a>
              {site.instagram && <> ou pelo <a href={site.instagram} target="_blank" rel="noreferrer">Instagram</a></>}.
            </p>
          </div>
          <div className="experiencia-desktop-detalhes">
            <div className="experiencia-desktop-ritmo">
              <h3>Um encontro de cerca de 3 horas</h3>
              <p>
                A experiência começa às 12h30 com linguiça campeira e pão colonial. Às 13h,
                começa a música ao vivo e o restante do cardápio chega à mesa. Para finalizar,
                servimos abacaxi grelhado.
              </p>
              <aside>
                <strong>Para quem vem com crianças</strong>
                <span>Temos espaço aberto para brincar, balanços e mesinha para desenhar. Às 12h30, cada criança pode preparar seu próprio espetinho.</span>
              </aside>
            </div>
            <div className="experiencia-desktop-cardapio">
              <h3>Cardápio da experiência</h3>
              <div className="experiencia-desktop-itens">
                <article>
                  <h4>Cortes na brasa</h4>
                  <p>Bife de chorizo, frango no espeto, panceta de porco, costelão e paleta de cordeiro.</p>
                </article>
                <article>
                  <h4>Acompanhamentos</h4>
                  <p>Arroz carreteiro, maionese, legumes na brasa e salada verde.</p>
                </article>
                <article>
                  <h4>Para encerrar</h4>
                  <p>Abacaxi grelhado, quitutes e café de cambona.</p>
                </article>
                <article>
                  <h4>Escolha do assador</h4>
                  <p>Os cortes são escolhidos a dedo pelo Jeve, têm procedência e são embalados a vácuo.</p>
                </article>
              </div>
            </div>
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
                <h3>Aproveite a experiência</h3>
                <p>As carnes e as bebidas chegam até você. No fim, a conta sai numa única comanda.</p>
              </li>
            </ol>
          </Reveal>
        </section>

        <section className="visite" id="visite">
          <Reveal className="visite-info">
            <div className="visite-cab">
              <Image src="/images/logo-horizontal.webp" alt={`Logo ${site.nome}`} width={774} height={470} />
              <h2>Venha nos visitar</h2>
            </div>
            <dl className="visite-dados">
              <div>
                <dt>Onde estamos</dt>
                <dd>
                  <a href={site.mapa} target="_blank" rel="noreferrer">{site.enderecoLinha1}<br />{site.enderecoLinha2}</a>
                </dd>
              </div>
              <div>
                <dt>Horário</dt>
                <dd>{site.horarios.map((h) => (<span key={h.dia}>{h.dia}<br />{h.horas}</span>))}</dd>
              </div>
              <div>
                <dt>Fale conosco</dt>
                <dd className="visite-links">
                  <a href={`tel:${site.telefoneLink}`}>{site.telefone}</a>
                  <a href={`https://wa.me/${site.telefoneLink.replace("+", "")}`} target="_blank" rel="noreferrer">WhatsApp</a>
                  {site.instagram && <a href={site.instagram} target="_blank" rel="noreferrer">Instagram</a>}
                </dd>
              </div>
            </dl>
            <ReservarButton className="btn btn-brasa">Faça sua reserva</ReservarButton>
          </Reveal>
          <Reveal className="visite-mapa" delay={120}>
            <iframe
              title={`Mapa: ${site.nome}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(site.endereco)}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </Reveal>
        </section>
      </main>

      <footer className="rodape">
        <div className="rodape-marca">
          <Image src="/images/logo.jpg" alt="" width={36} height={36} />
          <span>© {new Date().getFullYear()} {site.nome}</span>
        </div>
        <div className="rodape-links">
          <a href={`tel:${site.telefoneLink}`}>{site.telefone}</a>
          {site.instagram && <a href={site.instagram} target="_blank" rel="noreferrer">Instagram</a>}
          <a href={site.mapa} target="_blank" rel="noreferrer">Como chegar</a>
        </div>
      </footer>
    </>
  );
}


