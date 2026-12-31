import { posix } from "node:path";
import type { SatteriProcessorOptions } from "@astrojs/markdown-satteri";

/** Pages link to each other as `install.md#anchor`, which GitHub understands. This makes it `/pagurus/install/#anchor`. */
export const pageLinks: NonNullable<SatteriProcessorOptions["hastPlugins"]>[number] = {
  name: "page-links",
  element: {
    filter: ["a"],
    visit(node, ctx) {
      const href = node.properties?.["href"];
      const [, path, anchor = ""] = (typeof href === "string" && /^(?![a-z][a-z0-9+.-]*:|\/)([^#]+?)\.mdx?(#.*)?$/i.exec(href)) || [];
      const page = ctx.fileURL?.pathname.split("/src/content/docs/")[1];
      if (!path || !page) return;
      const target = posix.join("/", posix.dirname(page), path).replace(/\/index$/, "");
      ctx.setProperty(node, "href", `${target}/${anchor}`);
    },
  },
};
