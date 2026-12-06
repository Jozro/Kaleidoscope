import { institution } from "./social-schemas";
export function pageHead(title: string) {
  const text = `${title} — ${institution}`;
  const description = `Red social educativa privada de la ${institution}.`;
  return {
    meta: [
      { title: text },
      { name: "description", content: description },
      { property: "og:title", content: text },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
