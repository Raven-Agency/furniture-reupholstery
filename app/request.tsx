"use client";

import { ArrowGlyph } from "./arrow-glyph";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { ClientContact } from "./client-profile";

const shortHelp = "До 6 фотографий JPG, PNG или WebP, до 10 МБ каждая.";
const acceptedFormats = new Set(["image/jpeg", "image/png", "image/webp"]);

export function MobileMenu({ links, requestLabel = "Оценить по фото" }: { links: string[][]; requestLabel?: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  return <div className="mobile-menu" onKeyDown={event => {
    if (event.key === "Escape" && open) close();
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button className="menu-toggle" type="button" ref={button} aria-controls="mobile-links" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Закрыть" : "Меню"} <span className={open ? "menu-icon is-open" : "menu-icon"} aria-hidden="true" /></button>
    <nav id="mobile-links" aria-label="Мобильное меню" className={open ? "is-open" : undefined} aria-hidden={!open} inert={!open}>
      {links.map(([label, url]) => <a key={url} href={url} onClick={close}>{label}</a>)}
      <a href="#request" onClick={close}>{requestLabel}</a>
    </nav>
  </div>;
}

type RequestProfile = {
  name: string;
  contact: ClientContact;
  intents: string[];
  items: string[];
  demoNote?: string;
};

export function RequestForm({ profile }: { profile: RequestProfile }) {
  const { items: furniture, intents, contact, demoNote } = profile;
  const [intent, setIntent] = useState(intents[0]);
  const [item, setItem] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [note, setNote] = useState("");
  const [prefill, setPrefill] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  const summaryBox = useRef<HTMLTextAreaElement>(null);

  function applyParams(url: URL) {
    const selectedIntent = url.searchParams.get("intent") ?? "";
    const selectedItem = url.searchParams.get("item") ?? "";
    if (intents.includes(selectedIntent)) setIntent(selectedIntent);
    if (furniture.includes(selectedItem)) setItem(selectedItem);
    else if (!demoNote && selectedIntent) setItem("");
  }

  useEffect(() => {
    function readUrl() {
      applyParams(new URL(window.location.href));
    }

    function openRequest(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target) return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.hash !== "#request" || !url.searchParams.has("intent")) return;
      event.preventDefault();
      applyParams(url);
      if (window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const target = document.getElementById("request");
      if (target) {
        const headerH = document.querySelector<HTMLElement>(".masthead")?.getBoundingClientRect().height ?? 0;
        const y = Math.ceil(window.scrollY + target.getBoundingClientRect().top - headerH + 1);
        window.scrollTo({ top: Math.max(0, y), behavior: reduced ? "auto" : "smooth" });
      }
      form.current?.querySelector("select")?.focus({ preventScroll: true });
    }

    readUrl();
    window.addEventListener("popstate", readUrl);
    document.addEventListener("click", openRequest);
    return () => {
      window.removeEventListener("popstate", readUrl);
      document.removeEventListener("click", openRequest);
    };
  }, []);

  const itemRequired = intent === intents[0] || intent === "Осмотр мастером" || intent === "Выезд специалиста";
  const itemInvalid = attempted && itemRequired && !item;
  const descriptionInvalid = attempted && description.trim().length < 8;
  const summary = [
    demoNote ? `Мастерская «${profile.name}». ${intent}.` : `${profile.name}${/[.!?]$/.test(profile.name) ? "" : "."} ${intent}.`,
    item && `Мебель: ${item}.`,
    description.trim(),
    files.length > 0 && `Фото: ${files.length} (прикреплю к сообщению).`,
  ].filter(Boolean).join("\n");

  function choosePhotos(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    const bad = picked.some(file => !acceptedFormats.has(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024);
    const candidates = picked.filter(file => acceptedFormats.has(file.type) && file.size > 0 && file.size <= 10 * 1024 * 1024);
    const next = [...files];
    for (const candidate of candidates) {
      if (!next.some(file => file.name === candidate.name && file.size === candidate.size && file.lastModified === candidate.lastModified)) next.push(candidate);
    }
    setFiles(next.slice(0, 6));
    const errors = [];
    if (bad) errors.push("Некоторые фото не добавлены. Проверьте формат и размер.");
    if (next.length > 6) errors.push("Добавлены первые 6 фотографий.");
    setFileError(errors.join(" "));
  }

  function prepareRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (itemRequired && !item) {
      document.getElementById("request-item")?.focus();
      return;
    }
    if (description.trim().length < 8) {
      document.getElementById("request-description")?.focus();
      return;
    }
    setNote("");
    setPrefill(false);
    dialog.current?.showModal();
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary);
      setNote("Текст скопирован.");
    } catch {
      summaryBox.current?.focus();
      summaryBox.current?.select();
      setNote("Текст выделен. Скопируйте его с клавиатуры или через меню.");
    }
  }

  const whatsAppBase = contact.whatsApp;
  const whatsapp = whatsAppBase && prefill ? (() => {
    if (demoNote) return `${whatsAppBase}?text=${encodeURIComponent(summary)}`;
    const url = new URL(whatsAppBase);
    url.searchParams.set("text", summary);
    return url.toString();
  })() : whatsAppBase;

  return <>
    <form className="request-form" ref={form} onSubmit={prepareRequest} noValidate data-layer-id="form">
      <div className="field-pair">
        <div className="field"><label htmlFor="request-intent">Что нужно</label><select id="request-intent" value={intent} onChange={event => setIntent(event.target.value)}>{intents.map(value => <option key={value}>{value}</option>)}</select></div>
        <div className="field"><label htmlFor="request-item">{!demoNote && furniture.length > 1 ? "Изделие или вид работ" : "Какая мебель"}</label><select id="request-item" value={item} onChange={event => setItem(event.target.value)} required={itemRequired} aria-invalid={itemInvalid || undefined} aria-describedby={itemInvalid ? "item-error" : undefined}><option value="">{itemRequired ? "Выберите изделие" : "По желанию"}</option>{furniture.map(value => <option key={value}>{value}</option>)}</select>{itemInvalid && <p className="error" id="item-error">Выберите изделие.</p>}</div>
      </div>
      <div className="field">
        <label htmlFor="request-description">Опишите задачу</label>
        <textarea id="request-description" value={description} onChange={event => setDescription(event.target.value)} placeholder={demoNote ? "Например, у дивана просело сиденье и износилась ткань" : "Укажите размеры изделия и опишите, что хотите изменить"} required maxLength={700} aria-invalid={descriptionInvalid || undefined} aria-describedby={descriptionInvalid ? "description-error" : undefined} />
        {descriptionInvalid && <p className="error" id="description-error">Опишите задачу минимум в 8 символах.</p>}
      </div>
      <div className="upload">
        <label className="upload-button" htmlFor="request-photos"><span className="plus" aria-hidden="true" /> Добавить фото</label>
        <input id="request-photos" className="file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={choosePhotos} aria-describedby={fileError ? "file-help file-error" : "file-help"} />
        <p id="file-help">{shortHelp} {demoNote ? "Прикрепите их в мессенджере после подготовки заявки." : "При отправке добавьте их самостоятельно."}</p>
        {fileError && <p id="file-error" className="error" role="status">{fileError}</p>}
        {files.length > 0 && <ul className="file-list">{files.map((file, index) => <li key={`${file.name}-${file.lastModified}-${file.size}`}><span>{file.name}</span><button type="button" onClick={() => {
          setFiles(files.filter((_, position) => position !== index));
          setFileError("");
          document.getElementById("request-photos")?.focus();
        }} aria-label={`Убрать ${file.name}`}>×</button></li>)}</ul>}
      </div>
      <button className="action" ref={submitButton} type="submit">Подготовить заявку <span className="arrow" aria-hidden="true"><ArrowGlyph /></span></button>
      <p className="form-note">Текст и фотографии остаются в браузере до вашего действия.</p>
    </form>
    <dialog className="contact" ref={dialog} onClose={() => submitButton.current?.focus()} id="contact" data-section-id="contact" aria-labelledby="contact-title">
      <header className="contact-header" data-layer-id="heading"><h2 id="contact-title">Как связаться</h2><button className="close" type="button" aria-label="Закрыть диалог" onClick={() => dialog.current?.close()} autoFocus>×</button></header>
      <div className="contact-body" data-layer-id="summary">
        <p>{demoNote ? "Скопируйте текст и добавьте фотографии в мессенджере." : "Скопируйте текст и выберите, как связаться с компанией."}</p>
        <label className="sr" htmlFor="contact-summary">Текст заявки</label>
        <textarea ref={summaryBox} id="contact-summary" readOnly value={summary} />
        <button className="action" type="button" onClick={copySummary}>Скопировать текст</button>
        <p className="copy-note" role="status">{note}</p>
      </div>
      <div className="contact-channels" data-layer-id="channels">
        <p>{demoNote ?? contact.address}</p>
        {whatsAppBase && <label className="prefill"><input type="checkbox" checked={prefill} onChange={event => setPrefill(event.target.checked)} /> Подставить текст при открытии WhatsApp</label>}
        <nav aria-label="Способы связи">
          {contact.methods.map(channel => {
            const external = /^https?:/.test(channel.href);
            return <a key={channel.href} href={channel.href === whatsAppBase ? whatsapp : channel.href} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined}>{channel.label}{external && <> <ArrowGlyph /></>}</a>;
          })}
        </nav>
      </div>
    </dialog>
  </>;
}
