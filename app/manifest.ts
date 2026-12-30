import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "আইন জানি",
    short_name: "আইন জানি",
    description: "কোন ধারা লাগতে পারে আর এখন কী করবেন, সহজ বাংলায়।",
    lang: "bn",
    start_url: "/",
    display: "standalone",
    background_color: "#e9f0e8",
    theme_color: "#e9f0e8",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
