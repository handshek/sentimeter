// What a host needs before any Sentimeter install works. Pages, Markdown,
// llms.txt and the registry notes all read from here.

export const TAILWIND_UPGRADE_URL =
  "https://tailwindcss.com/docs/upgrade-guide";
export const SHADCN_TAILWIND_V4_URL = "https://ui.shadcn.com/docs/tailwind-v4";
export const SHADCN_INSTALL_URL = "https://ui.shadcn.com/docs/installation";
export const TAILWIND_UPGRADE_COMMAND = "npx @tailwindcss/upgrade";
export const SHADCN_UPDATE_COMMAND = "shadcn add button dialog --overwrite";

/** One line, repeated wherever a reader might install. */
export const REQUIREMENTS_LINE = "Requires Tailwind CSS v4 and React 19.";

export const REQUIREMENTS_UPGRADE = `Tailwind CSS v3 and React 18 are not supported. To upgrade Tailwind, run \`${TAILWIND_UPGRADE_COMMAND}\` (${TAILWIND_UPGRADE_URL}) and follow shadcn's Tailwind v4 guide (${SHADCN_TAILWIND_V4_URL}).`;

export const COMPONENTS_REQUIREMENT = `The components need a current shadcn Button and Dialog: the Button sizes xs and icon-sm, and the Dialog showCloseButton prop. The CLI keeps a Button or Dialog you already have, so if yours is older, run \`${SHADCN_UPDATE_COMMAND}\`.`;

export const SETUP_NOTES = [
  "Custom aliases: the CLI places feedback.tsx at components/ui/feedback.tsx, whatever your components.json aliases say. If your ui alias points elsewhere (such as @/shared/ui), move the file there and fix its imports.",
  'Vite: add the @/* path alias to tsconfig.app.json as well as tsconfig.json, for example "paths": { "@/*": ["./src/*"] }. The CLI reads only tsconfig.json, accepts it, and tsc -b then fails. Leave baseUrl out.',
  "The shadcn CLI exits 0 even when it wrote nothing, and it prints Added for a file it skipped because yours already exists. components/ui/feedback.tsx must be free before you install. To replace an existing file, pass --overwrite; it keeps no backup of your edits.",
  "Non-interactive installs (CI, agents): run shadcn init -d (or --defaults) once first so components.json exists. Without it the CLI asks Proceed? with no one to answer, writes nothing and exits 0, and -y does not skip that prompt. With -y and no terminal, an overwrite question goes unanswered the same way, so pass --overwrite when you mean to replace a file.",
  "Error page is for Next.js App Router only. It installs app/error.tsx, which Vite and other frameworks never load.",
];

export const SETUP_NOTES_MARKDOWN = SETUP_NOTES.map((note) => `- ${note}`).join(
  "\n",
);

/** The Markdown prerequisites block shared by every component and pattern. */
export const REQUIREMENTS_MARKDOWN = `${REQUIREMENTS_LINE} Also a configured shadcn project (${SHADCN_INSTALL_URL}) and TypeScript.
${REQUIREMENTS_UPGRADE}
${COMPONENTS_REQUIREMENT}

Setup notes:

${SETUP_NOTES_MARKDOWN}`;
