import type { ClientProfile } from "./client-profile";
import client647 from "../clients/Бест Мебель-647-yandex/profile.json";
import client648 from "../clients/MebelProfi-648-yandex/profile.json";
import client649 from "../clients/Студия-перетяжки.рф-649-yandex/profile.json";
import client650 from "../clients/GagashMebel-650-yandex/profile.json";
import client651 from "../clients/Перетяжкофф-651-yandex/profile.json";
import client652 from "../clients/Перетяжка мебели № 1-652-yandex/profile.json";
import client654 from "../clients/Divangood116-654-yandex/profile.json";
import client655 from "../clients/Мебель Рада-655-yandex/profile.json";
import client656 from "../clients/Мастерская мебели Рестарт-М-656-yandex/profile.json";
import client657 from "../clients/Мебельное ателье Милана-657-yandex/profile.json";
import client659 from "../clients/Мебельвек116-659-yandex/profile.json";
import client660 from "../clients/Добрый жук-660-yandex/profile.json";
import client661 from "../clients/MebelMan-661-yandex/profile.json";
import client663 from "../clients/Мастер Мебель-663-yandex/profile.json";
import client665 from "../clients/Ориент-665-yandex/profile.json";
import client667 from "../clients/Woodcam-667-yandex/profile.json";
import client668 from "../clients/Фаворит-668-yandex/profile.json";
import client672 from "../clients/Студия-перетяжки.рф-672-2gis/profile.json";
import client673 from "../clients/Mebelprofi-673-2gis/profile.json";
import client675 from "../clients/Бест мебель-675-2gis/profile.json";
import client678 from "../clients/Доктор мебель-678-2gis/profile.json";
import client680 from "../clients/GagashMebel-680-2gis/profile.json";
import client683 from "../clients/Компания по производству и перетяжке мягкой мебели-683-2gis/profile.json";
import client684 from "../clients/MebelMan-684-2gis/profile.json";
import client685 from "../clients/Обивка-685-2gis/profile.json";
import client686 from "../clients/Обивка 67-686-2gis/profile.json";
import client688 from "../clients/Компания по перетяжке стульев-688-2gis/profile.json";
import client689 from "../clients/Перетяжка мягкой мебели _НОВА.МЕ_ г.Казань-689-vk/profile.json";
import client690 from "../clients/Перетяжка и ремонт мебели в Казани-690-vk/profile.json";
import client692 from "../clients/Ремонт,перетяжка,обивка мебели в Казани-692-vk/profile.json";
import client693 from "../clients/Перетяжка мебели в Казани-693-vk/profile.json";
import client694 from "../clients/Перетяжка и ремонт мебели Казань-694-vk/profile.json";
import client696 from "../clients/Ремонт и перетяжка мебели в Казани-696-vk/profile.json";
import client697 from "../clients/Казань. Перетяжка и ремонт мягкой мебели.-697-vk/profile.json";
import client698 from "../clients/Профессиональная Перетяжка Мягкой Мебели Казани-698-vk/profile.json";
import client699 from "../clients/Ремонт и перетяжка мебели в Казани-699-vk/profile.json";
import client702 from "../clients/Перетяжка мебели Казань _ Luxord-702-vk/profile.json";
import client703 from "../clients/ПЕРЕТЯЖКА МЯГКОЙ МЕБЕЛИ!!!-703-vk/profile.json";
import client704 from "../clients/Перетяжка Мягкой Мебели-704-vk/profile.json";

import client653 from "../clients/653-peretyazhka-ru/profile.json";

import client658 from "../clients/658-nordit/profile.json";

import client687 from "../clients/687-obivka-vip/profile.json";

const profiles: ClientProfile[] = [
  client687,
  client658,
  client653,
  client647,
  client648,
  client649,
  client650,
  client651,
  client652,
  client654,
  client655,
  client656,
  client657,
  client659,
  client660,
  client661,
  client663,
  client665,
  client667,
  client668,
  client672,
  client673,
  client675,
  client678,
  client680,
  client683,
  client684,
  client685,
  client686,
  client688,
  client689,
  client690,
  client692,
  client693,
  client694,
  client696,
  client697,
  client698,
  client699,
  client702,
  client703,
  client704,
];


// A static import allow-list, not a path derived from request parameters.
// The exported profile contains public display data only; private manifests
// and source documents are deliberately outside this module graph.
const seen = new Set<string>();
const verifiedOfficialPages = new Map([
  ["653", "https://peretyazhka-mebeli-kazan.ru/kontakty/"],
  ["658", "https://norditpro.ru/kazan"],
  ["687", "https://obivka.vip/contacts"],
]);
const labels = new Set(["wa.me", "t.me", "max.ru", "vk.ru", "viber.click"]);
for (const p of profiles) {
  function check(valid: unknown, subject: string) {
    if (!valid) throw new Error(`Invalid demo ${p.id}: ${subject}`);
  }
  check(!seen.has(p.key) && !seen.has(p.id), "duplicate identity");
  check(/^\d+$/.test(p.id) && (p.key.includes(`-${p.id}-`) || (p.key.startsWith(`${p.id}-`) && /^[0-9]+-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.key))) && !/[\\/%\x00-\x1f]/.test(p.key), "identity");
  seen.add(p.key); seen.add(p.id);
  check(p.name && p.title && /^#[A-F0-9]{6}$/.test(p.background), "identity or surface");
  check(p.cards.length === 3 && p.prices.length >= 5 && p.questions.length === 5 &&
    p.reviews.length > 0 && p.materials.length >= 3, "missing content");
  check(p.primaryIntent === p.intents[0] && p.formItems.includes("Другое"), "form choices");
  check(p.contact.methods.length && p.contact.address, "contact");
  for (const { href } of p.contact.methods) {
    const target = new URL(href);
    check((target.protocol === "https:" && (labels.has(target.hostname) || verifiedOfficialPages.get(p.id) === href) && !target.username && !target.password)
      || /^tel:\+7\d{10}$/.test(href) || /^mailto:[^\s?@]+@[^\s?@]+$/.test(href), "channel");
  }
  check(!p.contact.whatsApp || (p.contact.whatsApp.startsWith("https://wa.me/") &&
    p.contact.methods.some(m => m.href === p.contact.whatsApp)), "WhatsApp");
  const prefix = `/client-media/${encodeURIComponent(p.key)}/`;
  const images = [p.logo, p.project.before, p.project.after, ...p.cards.map(c => c.image), ...p.materials.map(m => m.image)];
  for (const path of images.filter(Boolean) as string[]) {
    check(/^(sofa|chair|armchair|case-before|case-after|b2b-front|olive|leather|eco)$/.test(path) ||
      (path.startsWith(prefix) && /^[a-z-]+\.webp$/.test(path.slice(prefix.length))), "asset isolation");
  }
  for (const r of [...p.cards, ...p.prices]) {
    check(!r.item || (!r.fixture && p.formItems.includes(r.item)), "action to illustrative or missing field");
  }
  const ids = [...p.cards, ...p.prices, ...p.materials, ...p.reviews].map(r => r.id);
  check(new Set(ids).size === ids.length, "duplicate record");
}

export const clientProfiles = new Map(profiles.map(profile => [profile.key, profile]));
