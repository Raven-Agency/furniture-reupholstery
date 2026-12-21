import type { NextConfig } from "next";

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
