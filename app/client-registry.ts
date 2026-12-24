import type { ClientProfile } from "./client-profile";
import client647 from "../clients/647-best-mebel/profile.json";
import client648 from "../clients/648-mebelprofi/profile.json";
import client649 from "../clients/649-studiya-peretyazhki/profile.json";
import client650 from "../clients/650-gagashmebel/profile.json";
import client651 from "../clients/651-peretyazhkoff/profile.json";
import client652 from "../clients/652-peretyazhka-mebeli-1/profile.json";
import client654 from "../clients/654-divangood116/profile.json";
import client655 from "../clients/655-mebel-rada/profile.json";
import client656 from "../clients/656-restart-m/profile.json";
import client657 from "../clients/657-milana/profile.json";
import client659 from "../clients/659-mebelvek116/profile.json";
import client660 from "../clients/660-dobryy-zhuk/profile.json";
import client661 from "../clients/661-mebelman/profile.json";
import client663 from "../clients/663-master-mebel/profile.json";
import client665 from "../clients/665-orient/profile.json";
import client667 from "../clients/667-woodcam/profile.json";
import client668 from "../clients/668-favorit/profile.json";
import client672 from "../clients/672-studiya-peretyazhki/profile.json";
import client673 from "../clients/673-mebelprofi/profile.json";
import client675 from "../clients/675-best-mebel/profile.json";
import client678 from "../clients/678-doktor-mebel/profile.json";
import client680 from "../clients/680-gagashmebel/profile.json";
import client683 from "../clients/683-kompaniya-po-proizvodstvu-i-peretyazhke-myagkoy-mebeli/profile.json";
import client684 from "../clients/684-mebelman/profile.json";
import client685 from "../clients/685-obivka/profile.json";
import client686 from "../clients/686-obivka-67/profile.json";
import client688 from "../clients/688-kompaniya-po-peretyazhke-stulev/profile.json";
import client689 from "../clients/689-nova-me/profile.json";
import client690 from "../clients/690-softobivka/profile.json";
import client692 from "../clients/692-remont-peretyazhka-obivka-mebeli-v-kazani/profile.json";
import client693 from "../clients/693-peretyazhka-mebeli-v-kazani/profile.json";
import client694 from "../clients/694-velvet/profile.json";
import client696 from "../clients/696-remont-i-peretyazhka-mebeli-v-kazani/profile.json";
import client697 from "../clients/697-peretyazhka-i-remont-myagkoy-mebeli-kazan/profile.json";
import client698 from "../clients/698-professionalnaya-peretyazhka-myagkoy-mebeli-kazani/profile.json";
import client699 from "../clients/699-papamebel/profile.json";
import client702 from "../clients/702-luxord/profile.json";
import client703 from "../clients/703-peretyazhka-myagkoy-mebeli/profile.json";
import client704 from "../clients/704-mebelman/profile.json";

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
  check(/^\d+$/.test(p.id) && (p.key.startsWith(`${p.id}-`) && /^[0-9]+-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.key) && p.key.length <= 120) && !/[\\/%\x00-\x1f]/.test(p.key), "identity");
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
