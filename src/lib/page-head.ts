import { appName, appDescription } from "./app-brand";
export function pageHead(title: string) {
  const text = `${title} — ${appName}`;
  const description = appDescription;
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
