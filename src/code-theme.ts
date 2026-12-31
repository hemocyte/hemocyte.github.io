/**
 * The colors of code, on the dark color of a project. theme.css replaces the two colors that aren't
 * the plain text by ones that go with the project.
 */
const TEXT = "#fff3ec";
const VALUE = "#ffb78f";
const COMMENT = "#a5c8c6";

export const codeTheme = {
  name: "hemocyte",
  type: "dark" as const,
  colors: { "editor.background": "#0b4a4f", "editor.foreground": TEXT },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: COMMENT } },
    { scope: ["string", "constant", "variable", "entity.other.attribute-name", "support.constant"], settings: { foreground: VALUE } },
    { scope: ["keyword", "storage", "entity.name.tag", "support.type.property-name", "entity.name.section"], settings: { foreground: TEXT, fontStyle: "bold" } },
    { scope: ["variable.other.assignment"], settings: { foreground: TEXT } },
    { scope: ["keyword.operator", "punctuation"], settings: { foreground: TEXT, fontStyle: "" } },
  ],
};
