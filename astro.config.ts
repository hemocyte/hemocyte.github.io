import { satteri } from "@astrojs/markdown-satteri";
import starlight from "@astrojs/starlight";
import { defineConfig, passthroughImageService } from "astro/config";
import starlightGitHubAlerts from "starlight-github-alerts";
import starlightLlmsTxt from "starlight-llms-txt";
import { codeTheme } from "./src/code-theme.ts";
import { pageLinks } from "./src/links.ts";
import { projects } from "./src/projects.ts";

const description = "Fast, small programs, all written in Blood.";

export default defineConfig({
  site: "https://hemocyte.github.io",
  trailingSlash: "always",
  image: { service: passthroughImageService() },
  markdown: { processor: satteri({ hastPlugins: [pageLinks] }) },
  integrations: [
    starlight({
      title: "Hemocyte",
      description,
      favicon: "/favicon.svg",
      disable404Route: true,
      customCss: [
        "@fontsource-variable/figtree",
        "@fontsource-variable/gabarito",
        "@fontsource-variable/jetbrains-mono",
        "./src/styles/theme.css",
      ],
      // src/route.ts shows only the group of the page's own project.
      sidebar: projects.map((project) => ({
        label: project.name,
        items: [
          { slug: project.id },
          ...project.sidebar.map((group) => ({ label: group.label, items: group.pages.map((page) => ({ slug: `${project.id}/${page}` })) })),
        ],
      })),
      routeMiddleware: "./src/route.ts",
      components: {
        Footer: "./src/components/Footer.astro",
        Header: "./src/components/Header.astro",
        PageFrame: "./src/components/PageFrame.astro",
        PageTitle: "./src/components/PageTitle.astro",
        Sidebar: "./src/components/Sidebar.astro",
        TwoColumnContent: "./src/components/TwoColumnContent.astro",
      },
      expressiveCode: {
        themes: [codeTheme],
        minSyntaxHighlightingColorContrast: 0,
        useStarlightDarkModeSwitch: false,
        useStarlightUiThemeColors: false,
        defaultProps: { frame: "code", wrap: false },
        frames: { extractFileNameFromCode: false },
        styleOverrides: {
          borderRadius: "1.125rem",
          borderWidth: "0px",
          codeBackground: "var(--code)",
          codeFontFamily: "var(--__sl-font-mono)",
          codeFontSize: "0.875rem",
          codeLineHeight: "1.65",
          codePaddingBlock: "1.125rem",
          codePaddingInline: "1.375rem",
          uiFontFamily: "var(--__sl-font-mono)",
          uiFontSize: "0.8125rem",
          focusBorder: "var(--cream)",
          frames: {
            editorActiveTabBackground: "transparent",
            editorActiveTabForeground: "var(--on-dark-quiet)",
            editorActiveTabIndicatorTopColor: "transparent",
            editorActiveTabIndicatorBottomColor: "transparent",
            editorActiveTabBorderColor: "transparent",
            editorTabBarBackground: "var(--code)",
            editorTabBarBorderColor: "transparent",
            editorTabBarBorderBottomColor: "transparent",
            editorBackground: "var(--code)",
            frameBoxShadowCssValue: "none",
            inlineButtonForeground: "var(--cream)",
            inlineButtonBorder: "transparent",
            tooltipSuccessBackground: "var(--bright)",
            tooltipSuccessForeground: "var(--ink)",
          },
        },
      },
      plugins: [
        starlightGitHubAlerts(),
        starlightLlmsTxt({
          description,
          customSets: projects.map((project) => ({ label: project.name, description: project.description, paths: [project.id, `${project.id}/**`] })),
        }),
      ],
    }),
  ],
});
