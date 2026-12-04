import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components (`cacheComponents`) sąmoningai neįjungiame: beveik kiekvienas
  // puslapis priklauso nuo prisijungusio naudotojo, todėl paprasčiau, kai toks
  // puslapis tiesiog generuojamas kiekvienai užklausai (ankstesnis Next.js modelis).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
