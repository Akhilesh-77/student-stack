import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Student Stack — Campus Resource Exchange",
    short_name: "Student Stack",
    description:
      "Share More. Waste Less. RVCE student-only platform to buy, sell, rent, borrow, swap, and donate academic resources.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#FAF7EF",
    theme_color: "#FFE500",
    categories: ["education", "shopping", "utilities"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Explore Resources",
        short_name: "Explore",
        url: "/explore",
      },
      {
        name: "List an Item",
        short_name: "List Item",
        url: "/listings/new",
      },
      {
        name: "Messages",
        short_name: "Messages",
        url: "/messages",
      },
    ],
  };
}
