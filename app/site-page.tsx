import { ArrowGlyph } from "./arrow-glyph";
import Image, { getImageProps } from "next/image";
import type { CSSProperties, ReactNode } from "react";
import * as reference from "./content";
import { BrandText } from "./brand-text";
import type { ClientProfile, ClientProject } from "./client-profile";
import { MotionDirector } from "./motion-director";
import { MobileMenu, RequestForm } from "./request";
import { Startup } from "./startup";
import { UpholsteryMotion } from "./upholstery-motion";

const navigation = [["Услуги", "#services"], ["Работы", "#work"], ["Цены", "#prices"], ["Материалы", "#materials"]];

function Picture({ name, alt = "", eager = false, sizes = "(max-width: 700px) 90vw, 36vw" }: { name: string; alt?: string; eager?: boolean; sizes?: string }) {
  const src = name.startsWith("/") ? name : `/media/${name}.webp`;
  return <Image src={src} alt={alt} fill sizes={sizes} fetchPriority={eager ? "high" : "auto"} loading={eager ? "eager" : "lazy"} decoding="async" unoptimized={name.startsWith("/client-media/") || undefined} />;
}

function CriticalPicture({ name, alt = "", sizes, media, quality = 75, sources }: { name: string; alt?: string; sizes: string; media: string; quality?: number; sources?: string }) {
  const { props } = getImageProps({ src: `/media/${name}.webp`, alt, fill: true, sizes, quality, loading: "eager", fetchPriority: "low" });
  const image = <img {...props} />;
  return <>
    <link rel="preload" as="image" media={media} imageSrcSet={sources ?? props.srcSet} imageSizes={sizes} fetchPriority="high" />
    {sources ? <picture><source media={media} srcSet={sources} sizes={sizes} />{image}</picture> : image}
  </>;
}

const mobileChair = [480, 640, 768].map(width => `/media/hero-fit-v15-${width}.webp ${width}w`).join(", ");
const chairSizes = "(max-width: 700px) 81vw, (max-height: 800px) 46vw, (max-width: 1440px) 53vw, 840px";
const swatchSizes = "(max-width: 700px) 34vw, (max-width: 1830px) 22vw, 410px";
const referenceNumber = reference.company.demoNumber.replace(/\D/g, "");
const referenceWhatsApp = `https://wa.me/${referenceNumber}`;
const referenceRequest = {
  name: reference.company.name,
  contact: {
    address: "",
    whatsApp: referenceWhatsApp,
    methods: [
      { label: "Telegram", href: `https://t.me/+${referenceNumber}` },
      { label: "MAX", href: reference.company.maxUrl },
      { label: "WhatsApp", href: referenceWhatsApp },
    ],
  },
  intents: reference.intents,
  items: reference.furniture,
  demoNote: `Демонстрационный режим. Номер ${reference.company.demoNumber} предназначен для примера. MAX открывает веб-версию сервиса.`,
};
const enableStartup = `(() => {
  if (location.hash && location.hash !== "#top" && location.hash !== "#hero") return;
  const root = document.documentElement;
  root.dataset.startup = "loading";
  const release = () => {
    if (root.dataset.startup !== "loading") return;
    root.dataset.startup = "fallback_ready";
    root.dataset.startupRevealed = "true";
    performance.mark("forma:hero-revealed");
    document.dispatchEvent(new Event("forma:startup"));
  };
  const fallback = window.setTimeout(release, 8500);
  const escape = event => { if (event.key === "Escape") release(); };
  window.addEventListener("keydown", escape);
  document.addEventListener("forma:startup", () => {
    window.clearTimeout(fallback);
    window.removeEventListener("keydown", escape);
  }, { once: true });
})();`;

function Scene({ id, style = "", pin = false, children }: { id: string; style?: string; pin?: boolean; children: ReactNode }) {
  const content = <div className="wrap" data-layer-id="layout">{children}</div>;
  return <section id={id} data-section-id={id} data-pin={pin ? "" : undefined} aria-labelledby={`${id}-title`} className={style}>
    {pin ? <div className="pin-panel">{content}</div> : content}
  </section>;
}

function requestLink(intent = "Оценка по фото", item = "") {
  const query = new URLSearchParams({ intent });
  if (item) query.set("item", item);
  return `?${query}#request`;
}

function Action({ children, intent, item, variant = "" }: { children: ReactNode; intent?: string; item?: string; variant?: string }) {
  return <a className={`action ${variant}`} href={requestLink(intent, item)}>{children}<span className="arrow" aria-hidden="true"><ArrowGlyph /></span></a>;
}

export function UpholsterySite({ profile }: { profile?: ClientProfile }) {
  const name = profile?.name ?? reference.company.name;
  const services = profile?.cards ?? reference.services.map(card => ({ ...card, id: card.image, fixture: false }));
  const prices = profile?.prices.slice(0, 5) ?? reference.prices.map(([title, amount, item]) => ({ id: title, title, amount, item, fixture: false }));
  const projects: (ClientProject & { furniture?: string })[] = profile ? [profile.project] : reference.projects.map(project => ({
    ...project, captions: ["До", "После"], comparison: true, illustrative: false,
  }));
  const materials = profile?.materials ?? reference.materials.map(m => ({ ...m, id: m.image, fixture: false }));
  const steps = reference.steps;
  const questions = profile?.questions ?? reference.questions;
  const reviews = reference.reviews;
  const surface = profile ? { "--client-surface": profile.background } as CSSProperties : undefined;
  const pricesHaveExamples = prices.some(row => row.fixture);
  const examplesInServices = services.some(card => card.fixture);
  const chooseMaterial = !profile || profile.intents.includes("Подбор обивки");
  const actionIntent = profile?.primaryIntent ?? "Оценка по фото";
  const requestLabel = profile && actionIntent !== "Оценка по фото" ? "Уточнить стоимость" : "Оценить по фото";
  const comparison = !profile || profile.project.comparison;
  // Actual panel proportions, not nominal dimensions of the original wide case.
  const ratios = profile?.project.ratios;
  const panelLayout = ratios?.length ? {
    "--gallery-cols": ratios.map(r => 'minmax(0,' + r + 'fr)').join(' '),
    "--first-ratio": ratios[0], "--second-ratio": ratios[1],
    "--width-sum": ratios.reduce((sum, n) => sum + n, 0)
  } as CSSProperties : undefined;
  const reviewNote = "Отзывы клиентов готовятся к публикации.";
  const clientMark = profile?.id;
  const isNewDemo = profile && /^(653|658|687)-/.test(profile.key);
  const emblem = profile && ["647", "656", "672"].includes(profile.id);

  return <>
    <script dangerouslySetInnerHTML={{ __html: enableStartup }} />
    <Startup name={name} client={Boolean(profile)} surface={profile?.background} />
    <MotionDirector />
    <a className="skip" href="#main">К основному содержимому</a>
    <div id="top" aria-hidden="true" />
    <header className="masthead" data-client-site={clientMark} style={surface}>
      <div className="wrap header-inner">
        <a href="#top" className="brand" aria-label={name} data-object-id="wordmark" data-client-brand={profile ? (emblem ? "emblem" : profile.logo ? "logo" : "text") : undefined} data-startup-image={profile ? profile.logo ?? undefined : "/media/brand.webp"}>
          {profile ? <>
            {profile.logo && <span className="client-logo" aria-hidden="true">
              <Picture name={profile.logo} eager />
            </span>}
            <span className="client-wordmark" aria-hidden="true"><BrandText name={profile.logo ? name : profile.wordmark} /></span>
          </> : <>
            <Picture name="brand" eager sizes="(max-width: 1000px) 146px, (max-width: 1640px) 15vw, 247px" />
            <span className="brand-fallback" aria-hidden="true">{name}</span>
          </>}
        </a>
        <nav className="desktop-nav" aria-label="Основное меню">{navigation.map(([label, url]) => <a key={url} href={url}>{label}</a>)}</nav>
        <a className="header-request" href="#request">{requestLabel} <span aria-hidden="true"><ArrowGlyph /></span></a>
        <MobileMenu links={navigation} requestLabel={requestLabel} />
      </div>
    </header>
    <main id="main" data-client-site={clientMark} style={surface}>
      <Scene id="hero" style="hero">
        <div className="hero-set" data-layer-id="studio">
          <div className="hero-floor" data-layer-id="floor" aria-hidden="true" />
          <h1 className="hero-letter" id="hero-title" data-object-id="hero-lettering" data-startup-image="/media/h1.webp"><span className="sr hero-letter-text">Восстановим мебель.</span><CriticalPicture name="h1" media="(min-width: 701px)" sizes="(max-width: 1440px) 90vw, 1340px" /></h1>
          <div className="hero-product" data-layer-id="product-frame">
            <div className="hero-retreat">
              <div className="hero-shadow" data-layer-id="cast-shadow" aria-hidden="true" />
              <div className="hero-contact" data-layer-id="contact-shadow" aria-hidden="true" />
              <div className="hero-chair" data-object-id="hero-chair" data-startup-image="/media/hero.webp">
                <CriticalPicture name="hero" media="(max-width: 700px)" quality={68} sources={mobileChair} alt="Кресло с вариантами обивки" sizes={chairSizes} />
                <span className="chair-fallback">Изображение кресла недоступно</span>
              </div>
            </div>
          </div>
          <div className="hero-copy" data-layer-id="lead" data-client-quote={profile?.primaryIntent === "Уточнение стоимости" ? "" : undefined}>
            <p>{profile ? profile.title + "." : <>Перетяжка, ремонт<br className="hero-break" /> и реставрация<br className="hero-break" /> мягкой мебели.</>}</p>
            <Action intent={actionIntent}>{requestLabel}</Action>
            {isNewDemo && <small className="hero-demo-note">Кресло и образцы тканей — иллюстрации.</small>}
          </div>
          <aside className="swatch" data-object-id="material-inset">
            <div className="swatch-photo" data-layer-id="macro" data-startup-image="/media/boucle-macro.webp">
              <Picture name="boucle-macro" eager alt="Фактура обивочной ткани крупным планом" sizes={swatchSizes} />
            </div>
            <UpholsteryMotion chairSizes={chairSizes} swatchSizes={swatchSizes} />
            <div className="swatch-caption"><strong>Обивочные ткани</strong><a href="#materials">Выбрать материал</a></div>
          </aside>
        </div>
      </Scene>
      <div className="chapter-sequence">
      <div className="chapter-stage">
      <Scene id="work" style="dark work" pin>
        <div className="work-heading" data-layer-id="header">
          <h2 className="work-letter" id="work-title" data-object-id="work-lettering">{comparison
            ? <><span className="sr">Работы до и после</span><Picture name="h2" sizes="(max-width: 700px) 63vw, 440px" /></>
            : <span className="client-work-letter">{profile?.project.heading}</span>}</h2>
          <div className="hatching" aria-hidden="true" data-object-id="olive-hatch" />
        </div>
        {projects.length ? <div className="project-grid" data-layer-id="pairs" data-source-proportions={panelLayout ? "" : undefined} style={panelLayout}>{projects.map(project => <article className="project" key={project.title}>
          <div className="project-pair" data-single={!project.after || undefined}>
            <figure><div><Picture name={project.before} alt={profile ? `${project.title}. ${project.captions[0]}` : `${project.title} до восстановления`} sizes="(max-width: 700px) 43vw, 35vw" /></div><figcaption>{project.captions[0]}</figcaption></figure>
            {project.after && <figure><div className="work-after"><Picture name={project.after} alt={profile ? `${project.title}. ${project.captions[1]}` : `${project.title} после восстановления`} sizes="(max-width: 700px) 43vw, 35vw" /></div><figcaption>{project.captions[1]}</figcaption></figure>}
          </div>
          <div className="project-copy">
            <h3>{project.title}{profile && project.illustrative ? " *" : ""}</h3>
            <p>{profile && project.illustrative ? "* " : ""}{project.detail}</p>
            <Action intent={profile && project.illustrative ? "Консультация" : actionIntent} item={project.furniture} variant="inline">{profile ? "Обсудить похожую работу" : "Оценить похожую работу"}</Action>
          </div>
        </article>)}</div> : <p className="work-note">Фотографии работ готовятся к публикации.</p>}
      </Scene>
      <Scene id="services" style="dark services section" pin>
        <div className="section-lead" data-layer-id="heading"><h2 id="services-title">Что восстанавливаем</h2><p>{profile ? profile.title + "." : "Обновляем обивку и устраняем повреждения, из-за которых мебелью стало неудобно пользоваться."}</p></div>
        <div className="catalog" data-layer-id="catalog">
          {services.map(service => <article className="catalog-card" data-object-id={service.image} key={service.id} data-record={profile ? service.id : undefined} data-sample={service.fixture || undefined}>
            <div className="card-photo"><Picture name={service.image} alt={service.title} /></div>
            <div className="card-copy"><h3>{service.title}{service.fixture ? " *" : ""}</h3>{service.detail && <p>{service.detail}</p>}<Action intent={service.fixture ? "Консультация" : actionIntent} item={service.item} variant="inline">{service.fixture ? "Уточнить услугу" : "Узнать стоимость"}</Action></div>
          </article>)}
        </div>
        <div className="repairs" data-layer-id="detail">
          {profile ? <>
            <p>{examplesInServices ? "* Пример для консультации, услуга не подтверждена." : profile.id === "688" ? "Иллюстрации, не примеры готовых заказов." : profile.title + "."}</p>
            <p>{profile.expanded ? <a href="#catalogue">Смотреть полный перечень</a> : <a href="#faq">Какие работы можно обсудить?</a>}</p>
          </> : <>
            <p>Кровати, кухонные уголки и другая мягкая мебель</p>
            <p>Замена наполнителя, ремонт каркаса, пружинных блоков и механизмов</p>
          </>}
        </div>
      </Scene>
      <Scene id="prices" style="prices section" pin>
        <div className="price-layout">
          <div className="price-intro" data-layer-id="heading"><h2 id="prices-title">{profile?.priceTitle ?? "Сколько стоит перетяжка"}</h2><p>{profile?.priceNote ?? "Цена зависит от размеров, конструкции и состояния мебели. Материалы и доставка могут рассчитываться отдельно."}</p><Action intent={actionIntent}>{profile ? requestLabel : "Уточнить по фото"}</Action></div>
          <dl className="price-list" data-layer-id="rates">{prices.map(({ id, title, amount, item, fixture }) =>
            <div key={id} className="price-row" data-record={profile ? id : undefined} data-sample={fixture || undefined}>
              <dt><a href={requestLink(fixture ? "Консультация" : actionIntent, item)}>{title}{fixture ? " *" : ""}</a></dt><dd>{amount}</dd>
            </div>)}</dl>
          {pricesHaveExamples && <p className="client-note sample-price">* Пример стоимости, не прайс компании. В заявку эти суммы не попадают.</p>}
        </div>
      </Scene>
      </div>
      </div>
      {profile && (profile.expanded || profile.prices.length > 5) && <section id="catalogue" data-section-id="catalogue" className="section client-catalogue" aria-labelledby="catalogue-title">
        <div className="wrap">
          <h2 id="catalogue-title">Каталог работ</h2>
          <details>
            <summary>{profile.prices.length > 5 ? "Все услуги и цены" : "Все услуги"}<span className="plus" aria-hidden="true" /></summary>
            <div className="details-body"><p>{profile.serviceList}</p>
            {profile.prices.length > 5 && <dl className="price-list">
              {profile.prices.slice(5).map(row => <div key={row.id} className="price-row" data-record={row.id} data-sample={row.fixture || undefined}><dt><a href={requestLink(row.fixture ? "Консультация" : actionIntent, row.item)}>{row.title}{row.fixture ? " *" : ""}</a></dt><dd>{row.amount}</dd></div>)}
            </dl>}
            {profile.prices.slice(5).some(row => row.fixture) && <p className="client-note">* Пример стоимости, не прайс компании. В заявку эти суммы не попадают.</p>}</div>
          </details>
        </div>
      </section>}
      <Scene id="materials" style="dark materials section">
        <div className="section-lead" data-layer-id="heading"><h2 id="materials-title">{profile && ["660", "667"].includes(profile.id) ? "Отделка и обивка" : "Выберите обивку"}</h2><p>{profile ? (["660","667"].includes(profile.id) ? "Примеры для мягких частей. Обсудите возможность замены обивки до начала реставрации." : "Сравните фактуры. Наличие и состав материалов уточните при обращении.") : "Для дивана в гостиной, любимого кресла или стульев, которыми пользуются весь день."}</p></div>
        <div className="material-grid" data-layer-id="swatches">
          {materials.slice(0, 3).map(material => <figure data-object-id={material.image} key={material.id} data-record={profile ? material.id : undefined} data-sample={material.fixture || undefined}><div className="material-photo"><Picture name={material.image} alt={material.title} /></div><figcaption><h3>{material.title}{material.fixture ? " *" : ""}</h3><p>{material.detail}</p></figcaption></figure>)}
        </div>
        {materials.length > 3 && <details className="extra-samples">
          <summary>Ещё материалы<span className="plus" aria-hidden="true" /></summary>
          <div className="details-body"><div className="material-grid">{materials.slice(3).map(m => <figure key={m.id} data-record={m.id} data-sample={m.fixture || undefined}>
            <div className="material-photo"><Picture name={m.image} alt={m.title} /></div>
            <figcaption><h3>{m.title}{m.fixture ? " *" : ""}</h3><p>{m.detail}</p></figcaption>
          </figure>)}</div></div>
        </details>}
        {materials.some(m => m.fixture) && <p className="client-note">* Пример фактуры, не подтверждение наличия.</p>}
        <Action intent={chooseMaterial ? "Подбор обивки" : "Консультация"} variant="light">{chooseMaterial ? "Попросить подобрать материал" : "Уточнить материалы"}</Action>
      </Scene>
      <Scene id="benefits" style="benefits section">
        <div className="benefit-layout">
          <h2 id="benefits-title" data-layer-id="heading">Когда стоит восстановить мебель</h2>
          <div data-layer-id="situations">
            <ul className="benefit-list">
              <li><h3>Обивка износилась</h3><p>Потёртости, пятна и повреждения меняют вид мебели. Новый материал подбирают под ваш интерьер и привычки дома.</p></li>
              <li><h3>Сидеть стало неудобно</h3><p>Просевший наполнитель, скрип и люфт можно устранить при ремонте внутренних деталей.</p></li>
              <li><h3>Каркас хорошо сохранился</h3><p>Качественную мебель стоит оценить перед заменой. Восстановление позволяет сохранить подходящие габариты, посадку и форму.</p></li>
            </ul>
            <Action intent="Консультация" variant="inline">Обсудить вашу мебель</Action>
          </div>
        </div>
      </Scene>
      <Scene id="b2b" style="b2b section">
        <div className="business-layout">
          <figure data-layer-id="restaurant-scene">
            <div className="business-photo" role="img" aria-label="Мягкие ресторанные стулья на деревянных каркасах">
              {["rear", "middle", "front"].map(position => <div className={`business-unit ${position}`} data-object-id={`restaurant-chair-${position}`} key={position}>
                <div className="business-shadow" data-layer-id="contact-shadow" aria-hidden="true" />
                <div className="business-chair" data-layer-id="chair"><Picture name={`b2b-${position}`} sizes="(max-width: 700px) 28vw, 21vw" /></div>
              </div>)}
            </div>
            <figcaption>Иллюстрация</figcaption>
          </figure>
          <div data-layer-id="business-copy"><h2 id="b2b-title">{profile?.businessTitle ?? "Мягкая мебель для бизнеса"}</h2><p>{profile?.businessCopy ?? "Восстановление мебели ресторанов, гостиниц и офисов. Для предварительного расчёта укажите количество изделий и пришлите фотографии."}</p><Action intent={profile ? (profile.business ? "Заказ для организации" : "Консультация") : "Заказ для бизнеса"}>Обсудить объём работ</Action></div>
        </div>
      </Scene>
      <Scene id="process" style="process section">
        <h2 id="process-title" data-layer-id="heading">Как проходит работа</h2>
        <ol className="steps" data-layer-id="steps">{steps.map(([title, detail], index) => <li key={title}><span className="step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{detail}</p></li>)}</ol>
        <Action intent={profile ? (profile.intents.includes("Выезд специалиста") ? "Выезд специалиста" : "Консультация") : "Осмотр мастером"} variant="inline">{profile && !profile.intents.includes("Выезд специалиста") ? "Уточнить порядок работы" : "Запросить осмотр"}</Action>
      </Scene>
      <Scene id="reviews" style="dark reviews section">
        <div className="proof-layout"><h2 id="reviews-title" data-layer-id="heading">Отзывы</h2>
          {profile ? <div className="review-grid" data-layer-id="quotes">{profile.reviews.map(r =>
            <figure key={r.id} data-record={r.id} data-sample={r.fixture || undefined}>
              <blockquote>{r.quote}{r.fixture ? " *" : ""}</blockquote>
              <figcaption>{r.fixture ? "* Вымышленный пример, не отзыв о компании." : r.sourceLabel ?? (profile.id === "650" ? "Из отзыва о мебели на Яндекс Картах" : "Фрагмент отзыва на Яндекс Картах")}</figcaption>
            </figure>)}</div> : reviews.length ? <div className="review-grid" data-layer-id="quotes">{reviews.map(({ author, quote, source }) => <figure key={author}><blockquote>{quote}</blockquote><figcaption>{source ? <a href={source}>{author}</a> : author}</figcaption></figure>)}</div> : <p data-layer-id="status">{reviewNote}</p>}
        </div>
      </Scene>
      <div className="answers">
        <Scene id="warranty" style="warranty section">
          <h2 id="warranty-title" data-layer-id="heading">{profile && !profile.warranty ? "Условия заказа" : "Гарантия"}</h2><p data-layer-id="detail">{profile ? profile.warranty ?? profile.conditions : "Уточните применимые условия гарантии при согласовании объёма работ."}</p><Action intent="Консультация" variant="inline">Уточнить условия</Action>
        </Scene>
        <Scene id="faq" style="faq section">
          <h2 id="faq-title" data-layer-id="heading">Частые вопросы</h2>
          <div className="faq-list" data-layer-id="questions">{questions.map(([question, answer]) => <details key={question}><summary>{question}<span className="plus" aria-hidden="true" /></summary><div className="details-body"><p>{answer}</p></div></details>)}</div>
        </Scene>
      </div>
      <Scene id="request" style="dark request section">
        <div className="request-layout">
          <div className="request-copy" data-layer-id="heading"><h2 id="request-title">Покажите<br /> вашу мебель.</h2><p>{profile && actionIntent !== "Оценка по фото" ? "Опишите задачу и добавьте фотографии при необходимости." : "Общий вид и крупные планы повреждений помогут оценить объём работ и стоимость."}</p>{profile && <p className="client-address">{profile.contact.address}</p>}</div>
          <RequestForm profile={profile ? { name, contact: profile.contact, intents: profile.intents, items: profile.formItems } : referenceRequest} />
        </div>
      </Scene>
    </main>
    <footer className="dark footer" data-client-site={clientMark}><div className="wrap footer-inner"><a href="#top" className="footer-name">{profile?.logo && <span className="client-logo" aria-hidden="true"><Picture name={profile.logo} /></span>}{name}</a><p>{profile ? "Демонстрация сайта" : "Демонстрационный сайт вымышленной мастерской"}</p><a href="#top">Наверх <span aria-hidden="true"><ArrowGlyph up /></span></a></div></footer>
  </>;
}
