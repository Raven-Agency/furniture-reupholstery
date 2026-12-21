import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clientProfiles } from "../../client-registry";
import { UpholsterySite } from "../../site-page";

type Props = { params: Promise<{ clientKey: string }> };

// These pages have no request-time inputs: approved public profiles are
// imported from the deployment and the request form handles URL state in
// the browser. Emit HTML/RSC for each canonical key during the same build.
// Keep runtime matching for alternate encodings and the existing 404 path.
export function generateStaticParams() {
  return [...clientProfiles.keys()].map(clientKey => ({ clientKey }));
}

// Production routing can hand App Router the percent-encoded segment. Match
// the exact canonical spelling in addition to the decoded registry key.
const encodedProfiles = new Map(
  [...clientProfiles.values()].map(profile => [encodeURIComponent(profile.key), profile]),
);

async function resolveProfile(params: Props["params"]) {
  const { clientKey } = await params;
  const profile = clientProfiles.get(clientKey) ?? encodedProfiles.get(clientKey);
  if (!profile) notFound();
  return profile;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await resolveProfile(params);
  const clientPath = `/clients/${encodeURIComponent(profile.key)}`;
  const icon = `/client-media/${encodeURIComponent(profile.key)}/icon.webp`;
  const description = profile.title[0].toLocaleLowerCase("ru") + profile.title.slice(1);

  return {
    title: `${profile.name} — ${description}`,
    description: profile.title,
    alternates: { canonical: clientPath },
    robots: { index: false, follow: false },
    icons: { icon: { url: icon, type: "image/webp", sizes: "128x128" } },
    openGraph: { title: profile.name, description: profile.title, url: clientPath, locale: "ru_RU", type: "website" },
  };
}

export default async function ClientPage({ params }: Props) {
  const profile = await resolveProfile(params);
  return <UpholsterySite profile={profile} key={profile.key} />;
}
