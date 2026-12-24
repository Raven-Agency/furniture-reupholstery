import type { NextConfig } from "next";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import legacyRoutes from "./client-legacy-routes.json";

function clientRedirects() {
  const keys = new Set(readdirSync(join(process.cwd(), "clients")));
  const redirects: {source: string; destination: string; permanent: boolean}[] = [];
  const sources = new Set<string>();
  const add = (source: string, destination: string) => {
    if (sources.has(source)) throw new Error("Duplicate legacy route");
    sources.add(source);
    redirects.push({ source, destination, permanent: true });
  };
  for (const [old, key] of Object.entries(legacyRoutes)) {
    if (!keys.has(key) || !/^\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key) ||
        keys.has(old) || old.normalize("NFC") !== old || /[<>:"/\\|?*#%\x00-\x1f]/u.test(old)) {
      throw new Error("Invalid legacy client map");
    }
    const id = key.split("-")[0];
    if (!old.includes(`-${id}-`)) throw new Error("Mismatched legacy client ID");
    const encoded = encodeURIComponent(old);
    const strict = encoded.replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
    const media = readdirSync(join(process.cwd(), "public/client-media", key));
    for (const spelling of new Set([encoded, strict])) {
      add(`/clients/${spelling}`, `/clients/${key}`);
      // Existing asset URLs also remain usable; enumerate only published media.
      for (const file of media) {
        if (!/^[a-z-]+\.webp$/.test(file)) throw new Error("Invalid client media filename");
        add(`/client-media/${spelling}/${file}`, `/client-media/${key}/${file}`);
      }
    }
  }
  // Verified second source for the same workshop, not a second profile.
  if (!keys.has("653-peretyazhka-ru") || keys.has("695-peretyazhka-ru")) throw new Error("Invalid duplicate route mapping");
  add("/clients/695-peretyazhka-ru", "/clients/653-peretyazhka-ru");
  return redirects;
}

const config: NextConfig = {
  output: "standalone",
  devIndicators: false,
  allowedDevOrigins: [
    "ais-dev-zj4qyljpwrj5lmm7nnaoue-567115769745.us-east1.run.app",
    "ais-pre-zj4qyljpwrj5lmm7nnaoue-567115769745.us-east1.run.app",
    "*.us-east1.run.app",
    "*.run.app",
    "localhost",
    "127.0.0.1",
  ],
  images: { qualities: [68, 75] },
  async redirects() { return clientRedirects(); },
  async headers() {
    return [{
      source: "/clients/:clientKey",
      // Reusing the build artifact inside Next must not turn a client
      // HTML/RSC response into a publicly retained CDN representation.
      headers: [{ key: "Cache-Control", value: "private, no-cache, no-store, max-age=0, must-revalidate" }],
    }];
  },
};

export default config;
