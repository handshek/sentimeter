import { readFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";
import { REGISTRY_URL, SITE_URL } from "../site.config";

export const REGISTRY_BASE_URL = `${REGISTRY_URL}/r`;

export type SourceMapping = Readonly<{
  source: string;
  staged: string;
  target: string;
  /** Defaults to registry:component. Primitives that land in components/ui use registry:ui. */
  type?: "registry:ui" | "registry:component";
  item:
    | "feedback-system"
    | "feedback"
    | "feedback-form"
    | "survey"
    | "response-feedback"
    | "toast-feedback"
    | "selection-feedback"
    | "floating-feedback"
    | "report-problem"
    | "error-feedback"
    | "was-this-helpful"
    | "after-task-rating"
    | "cancel-flow-survey";
}>;

export type PlannedArtifact = Readonly<{
  source: string;
  staged: string;
  target: string;
  item: SourceMapping["item"];
  content: string;
}>;

export const SOURCE_MAPPINGS: readonly SourceMapping[] = [
  {
    source: "feedback-system.ts",
    staged: "feedback-system/index.ts",
    target: "components/sentimeter/feedback-system/index.ts",
    item: "feedback-system",
  },
  {
    source: "types.ts",
    staged: "feedback-system/types.ts",
    target: "components/sentimeter/feedback-system/types.ts",
    item: "feedback-system",
  },
  {
    source: "design-system.ts",
    staged: "feedback-system/design-system.ts",
    target: "components/sentimeter/feedback-system/design-system.ts",
    item: "feedback-system",
  },
  {
    source: "core/errors.ts",
    staged: "feedback-system/core/errors.ts",
    target: "components/sentimeter/feedback-system/core/errors.ts",
    item: "feedback-system",
  },
  {
    source: "core/use-widget-machine.ts",
    staged: "feedback-system/core/use-widget-machine.ts",
    target: "components/sentimeter/feedback-system/core/use-widget-machine.ts",
    item: "feedback-system",
  },
  {
    source: "core/use-feedback-submission.ts",
    staged: "feedback-system/core/use-feedback-submission.ts",
    target:
      "components/sentimeter/feedback-system/core/use-feedback-submission.ts",
    item: "feedback-system",
  },
  {
    source: "core/browser-context.ts",
    staged: "feedback-system/core/browser-context.ts",
    target: "components/sentimeter/feedback-system/core/browser-context.ts",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-form-parts.tsx",
    staged: "feedback-system/compound/feedback-form-parts.tsx",
    target:
      "components/sentimeter/feedback-system/compound/feedback-form-parts.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-context.tsx",
    staged: "feedback-system/compound/feedback-context.tsx",
    target:
      "components/sentimeter/feedback-system/compound/feedback-context.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-description.tsx",
    staged: "feedback-system/compound/feedback-description.tsx",
    target:
      "components/sentimeter/feedback-system/compound/feedback-description.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-footer.tsx",
    staged: "feedback-system/compound/feedback-footer.tsx",
    target:
      "components/sentimeter/feedback-system/compound/feedback-footer.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-input.tsx",
    staged: "feedback-system/compound/feedback-input.tsx",
    target: "components/sentimeter/feedback-system/compound/feedback-input.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-rating.tsx",
    staged: "feedback-system/compound/feedback-rating.tsx",
    target:
      "components/sentimeter/feedback-system/compound/feedback-rating.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-response.tsx",
    staged: "feedback-system/compound/feedback-response.tsx",
    target:
      "components/sentimeter/feedback-system/compound/feedback-response.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-title.tsx",
    staged: "feedback-system/compound/feedback-title.tsx",
    target: "components/sentimeter/feedback-system/compound/feedback-title.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/feedback-widget.tsx",
    staged: "feedback-system/compound/feedback-widget.tsx",
    target:
      "components/sentimeter/feedback-system/compound/feedback-widget.tsx",
    item: "feedback-system",
  },
  {
    source: "compound/index.ts",
    staged: "feedback-system/compound/index.ts",
    target: "components/sentimeter/feedback-system/compound/index.ts",
    item: "feedback-system",
  },
  {
    source: "feedback.tsx",
    staged: "feedback.tsx",
    target: "components/ui/feedback.tsx",
    type: "registry:ui",
    item: "feedback",
  },
  // The old form and reasons survey ship with the old system until no block
  // imports them, then go with it.
  {
    source: "feedback-form.tsx",
    staged: "feedback-form.tsx",
    target: "components/sentimeter/feedback-form.tsx",
    item: "feedback-system",
  },
  {
    source: "reasons-survey.tsx",
    staged: "reasons-survey.tsx",
    target: "components/sentimeter/reasons-survey.tsx",
    item: "feedback-system",
  },
  {
    source: "survey.tsx",
    staged: "survey.tsx",
    target: "components/ui/survey.tsx",
    type: "registry:ui",
    item: "survey",
  },
  {
    source: "blocks/feedback-form.tsx",
    staged: "blocks/feedback-form.tsx",
    target: "components/sentimeter/blocks/feedback-form.tsx",
    item: "feedback-form",
  },
  {
    source: "blocks/response-feedback.tsx",
    staged: "blocks/response-feedback.tsx",
    target: "components/sentimeter/blocks/response-feedback.tsx",
    item: "response-feedback",
  },
  {
    source: "blocks/toast-feedback.tsx",
    staged: "blocks/toast-feedback.tsx",
    target: "components/sentimeter/blocks/toast-feedback.tsx",
    item: "toast-feedback",
  },
  {
    source: "blocks/selection-feedback.tsx",
    staged: "blocks/selection-feedback.tsx",
    target: "components/sentimeter/blocks/selection-feedback.tsx",
    item: "selection-feedback",
  },
  {
    source: "blocks/floating-feedback.tsx",
    staged: "blocks/floating-feedback.tsx",
    target: "components/sentimeter/blocks/floating-feedback.tsx",
    item: "floating-feedback",
  },
  {
    source: "blocks/report-problem.tsx",
    staged: "blocks/report-problem.tsx",
    target: "components/sentimeter/blocks/report-problem.tsx",
    item: "report-problem",
  },
  {
    source: "blocks/error-feedback.tsx",
    staged: "blocks/error-feedback.tsx",
    target: "app/error.tsx",
    item: "error-feedback",
  },
  {
    source: "blocks/was-this-helpful.tsx",
    staged: "blocks/was-this-helpful.tsx",
    target: "components/sentimeter/blocks/was-this-helpful.tsx",
    item: "was-this-helpful",
  },
  {
    source: "blocks/after-task-rating.tsx",
    staged: "blocks/after-task-rating.tsx",
    target: "components/sentimeter/blocks/after-task-rating.tsx",
    item: "after-task-rating",
  },
  {
    source: "blocks/cancel-flow-survey.tsx",
    staged: "blocks/cancel-flow-survey.tsx",
    target: "components/sentimeter/blocks/cancel-flow-survey.tsx",
    item: "cancel-flow-survey",
  },
] as const;

// One line every item's post-install note repeats, so a failed build points
// at the cause.
const REQUIREMENTS_NOTE =
  "Requires Tailwind CSS v4 and React 19, and a current shadcn Button and Dialog (run shadcn add button dialog --overwrite if yours is older). Upgrade Tailwind with npx @tailwindcss/upgrade; guide: https://ui.shadcn.com/docs/tailwind-v4";

const itemNote = (title: string, extra = "") =>
  `Added ${title}. ${extra}${REQUIREMENTS_NOTE}\n\nDocs: ${SITE_URL}/components/getting-started`;

const EMOJI_FEEDBACK_DOCS = `Added components/ui/feedback.tsx. Compose it, and delete any part you don't need:

<Feedback
  onSubmit={async (feedback) => {
    // feedback is { value, label, tone, note, choices }. Throw to show the error and Retry.
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(feedback),
    })
    if (!response.ok) throw new Error("Couldn't save your feedback.")
  }}
>
  <FeedbackTitle>Please leave feedback</FeedbackTitle>
  <FeedbackFaces />
  <FeedbackNote placeholder="Tell us more (optional)" />
  <FeedbackError />
  <FeedbackFooter>
    <FeedbackCancel />
    <FeedbackSend />
  </FeedbackFooter>
  <FeedbackThanks />
</Feedback>

${REQUIREMENTS_NOTE}

Docs: ${SITE_URL}/components/getting-started`;

const IMPORT_REWRITES = new Map<string, string>([
  ["@workspace/ui/components/button", "@/components/ui/button"],
  // Removed at install: shadcn swaps each placeholder for the host's icons.
  [
    "@workspace/ui/components/icon-placeholder",
    "@/components/icon-placeholder",
  ],
  ["@workspace/ui/components/textarea", "@/components/ui/textarea"],
  ["@workspace/ui/components/input", "@/components/ui/input"],
  ["@workspace/ui/components/label", "@/components/ui/label"],
  ["@workspace/ui/components/popover", "@/components/ui/popover"],
  ["@workspace/ui/components/sheet", "@/components/ui/sheet"],
  ["@workspace/ui/components/dialog", "@/components/ui/dialog"],
  ["@workspace/ui/lib/utils", "@/lib/utils"],
]);

// Any React web host already has both, so neither is installed with an item.
const HOST_EXTERNAL_IMPORTS = new Set(["react", "react-dom"]);

export class RegistryAdapterError extends Error {
  constructor(
    readonly code:
      | "artifact_conflict"
      | "bad_import"
      | "invalid_manifest"
      | "missing_source"
      | "output_drift"
      | "command_failed"
      | "relative_import_not_mapped",
    message: string,
  ) {
    super(message);
    this.name = "RegistryAdapterError";
  }
}

export function createExpectedRegistry(
  mappings: readonly SourceMapping[] = SOURCE_MAPPINGS,
) {
  validateMappings(mappings);

  const filesFor = (item: SourceMapping["item"]) =>
    mappings
      .filter((mapping) => mapping.item === item)
      .map((mapping) => ({
        path: `.generated/sentimeter/${mapping.staged}`,
        type: mapping.type ?? ("registry:component" as const),
        target: mapping.target,
      }));

  return {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "sentimeter",
    homepage: SITE_URL,
    items: [
      {
        name: "feedback-system",
        type: "registry:block",
        title: "Feedback System",
        description:
          "Core types, submission errors, and compound components for Sentimeter widgets.",
        dependencies: ["lucide-react"],
        registryDependencies: ["button", "textarea", "label"],
        files: filesFor("feedback-system"),
      },
      {
        name: "feedback",
        type: "registry:ui",
        title: "Feedback",
        description:
          "A feedback primitive in one file (components/ui/feedback.tsx). Compose Feedback with Title, Description, one picker (Faces, Stars, Thumbs, Scale, Options, or your own Choices), Note, Error, Footer, Cancel, Send and Thanks, and pass onSubmit({ value, label, tone, note, choices }). Icons follow the project's icon library (lucide, tabler, hugeicons, phosphor or remixicon); faces can also use emoji.",
        registryDependencies: ["button", "textarea"],
        docs: EMOJI_FEEDBACK_DOCS,
        files: filesFor("feedback"),
      },
      {
        name: "feedback-form",
        type: "registry:block",
        title: "Feedback Form",
        docs: itemNote("Feedback Form"),
        description:
          "A feedback form built from the Feedback parts: Bug, Idea or Other, a message, then an optional name and email.",
        dependencies: ["lucide-react"],
        registryDependencies: [
          `${REGISTRY_BASE_URL}/feedback.json`,
          "button",
          "input",
          "label",
        ],
        files: filesFor("feedback-form"),
      },
      {
        name: "survey",
        type: "registry:ui",
        title: "Survey",
        docs: itemNote("Survey"),
        description:
          "A card that asks several questions one step at a time (components/ui/survey.tsx). Each SurveyStep holds the Feedback parts; onSubmit(answers) saves every answer at Finish.",
        registryDependencies: [`${REGISTRY_BASE_URL}/feedback.json`, "button"],
        files: filesFor("survey"),
      },
      {
        name: "response-feedback",
        type: "registry:block",
        title: "Response Feedback",
        docs: itemNote("Response Feedback"),
        description:
          "Thumbs under an AI or chat answer; thumbs down asks why with reason chips and a note.",
        registryDependencies: [`${REGISTRY_BASE_URL}/feedback.json`, "button"],
        files: filesFor("response-feedback"),
      },
      {
        name: "toast-feedback",
        type: "registry:block",
        title: "Toast Feedback",
        docs: itemNote("Toast Feedback"),
        description:
          "A once-per-session toast after a failure that opens the feedback card.",
        dependencies: ["lucide-react"],
        registryDependencies: [
          `${REGISTRY_BASE_URL}/feedback-form.json`,
          "button",
        ],
        files: filesFor("toast-feedback"),
      },
      {
        name: "selection-feedback",
        type: "registry:block",
        title: "Selection Feedback",
        docs: itemNote("Selection Feedback"),
        description:
          "Select text to suggest an edit or report it, with the quote attached.",
        dependencies: ["lucide-react"],
        registryDependencies: [`${REGISTRY_BASE_URL}/feedback.json`, "button"],
        files: filesFor("selection-feedback"),
      },
      {
        name: "floating-feedback",
        type: "registry:block",
        title: "Floating feedback button",
        docs: itemNote("Floating feedback button"),
        description:
          "A floating Feedback pill with a desktop popover and mobile bottom sheet.",
        dependencies: ["lucide-react"],
        registryDependencies: [
          `${REGISTRY_BASE_URL}/feedback.json`,
          "button",
          "popover",
          "sheet",
        ],
        files: filesFor("floating-feedback"),
      },
      {
        name: "report-problem",
        type: "registry:block",
        title: "Report a problem",
        docs: itemNote("Report a problem"),
        description: "A header button that opens a feedback form in a dialog.",
        dependencies: ["lucide-react"],
        registryDependencies: [
          `${REGISTRY_BASE_URL}/feedback.json`,
          "button",
          "dialog",
        ],
        files: filesFor("report-problem"),
      },
      {
        name: "error-feedback",
        type: "registry:block",
        title: "Error page",
        docs: itemNote(
          "Error page",
          "Error page is for Next.js App Router only (it installs app/error.tsx). ",
        ),
        description:
          "A Next.js error boundary with inline feedback and a retry action.",
        dependencies: ["lucide-react"],
        registryDependencies: [`${REGISTRY_BASE_URL}/feedback.json`, "button"],
        files: filesFor("error-feedback"),
      },
      {
        name: "was-this-helpful",
        type: "registry:block",
        title: "Was this helpful?",
        docs: itemNote("Was this helpful?"),
        description:
          "Inline thumbs feedback below docs, help articles, or AI answers.",
        registryDependencies: [`${REGISTRY_BASE_URL}/feedback.json`],
        files: filesFor("was-this-helpful"),
      },
      {
        name: "after-task-rating",
        type: "registry:block",
        title: "After-task rating",
        docs: itemNote("After-task rating"),
        description: "A checkout success message followed by an emoji rating.",
        dependencies: ["lucide-react"],
        registryDependencies: [`${REGISTRY_BASE_URL}/feedback.json`],
        files: filesFor("after-task-rating"),
      },
      {
        name: "cancel-flow-survey",
        type: "registry:block",
        title: "Cancel-flow survey",
        docs: itemNote("Cancel-flow survey"),
        description:
          "A cancellation dialog with reasons and a host-owned cancel action.",
        registryDependencies: [
          `${REGISTRY_BASE_URL}/feedback.json`,
          "button",
          "dialog",
        ],
        files: filesFor("cancel-flow-survey"),
      },
    ],
  } as const;
}

export async function planRegistryArtifacts(options: {
  sourceRoot: string;
  mappings?: readonly SourceMapping[];
}): Promise<readonly PlannedArtifact[]> {
  const mappings = options.mappings ?? SOURCE_MAPPINGS;
  validateMappings(mappings);
  const mappedSources = new Set(mappings.map((mapping) => mapping.source));
  const targetBySource = new Map(
    mappings.map((mapping) => [mapping.source, mapping.target]),
  );
  const mappedTargets = new Set(mappings.map((mapping) => mapping.target));
  const declaredDependencies = getDeclaredDependencies(mappings);

  const artifacts = await Promise.all(
    mappings.map(async (mapping) => {
      const sourcePath = path.join(options.sourceRoot, mapping.source);
      let content: string;
      try {
        content = await readFile(sourcePath, "utf8");
      } catch (error) {
        if (isMissingFileError(error)) {
          throw new RegistryAdapterError(
            "missing_source",
            `Canonical Widget source is missing: ${mapping.source}`,
          );
        }
        throw error;
      }

      return {
        ...mapping,
        content: validateAndRewriteImports({
          content,
          source: mapping.source,
          mappedSources,
          target: mapping.target,
          targetBySource,
          mappedTargets,
          declaredDependencies:
            declaredDependencies.get(mapping.item) ?? HOST_EXTERNAL_IMPORTS,
        }),
      };
    }),
  );

  validateStagedImports(artifacts);
  return artifacts;
}

export function validateManifest(
  actual: unknown,
  mappings: readonly SourceMapping[] = SOURCE_MAPPINGS,
): void {
  const expected = createExpectedRegistry(mappings);
  if (stableJson(actual) !== stableJson(expected)) {
    throw new RegistryAdapterError(
      "invalid_manifest",
      "apps/registry/registry.json does not match the explicit Registry Item map.",
    );
  }
}

function validateMappings(mappings: readonly SourceMapping[]): void {
  const seenSources = new Set<string>();
  const seenStaged = new Set<string>();
  const seenTargets = new Set<string>();

  for (const mapping of mappings) {
    validateRelativePath(mapping.source, "source");
    validateRelativePath(mapping.staged, "staged output");
    validateRelativePath(mapping.target, "host target");

    if (seenSources.has(mapping.source)) {
      throw new RegistryAdapterError(
        "artifact_conflict",
        `Duplicate canonical source mapping: ${mapping.source}`,
      );
    }
    if (seenStaged.has(mapping.staged)) {
      throw new RegistryAdapterError(
        "artifact_conflict",
        `Duplicate staged output mapping: ${mapping.staged}`,
      );
    }
    if (seenTargets.has(mapping.target)) {
      throw new RegistryAdapterError(
        "artifact_conflict",
        `Duplicate host target mapping: ${mapping.target}`,
      );
    }

    seenSources.add(mapping.source);
    seenStaged.add(mapping.staged);
    seenTargets.add(mapping.target);
  }
}

function validateRelativePath(value: string, label: string): void {
  const normalized = path.posix.normalize(value);
  if (
    path.posix.isAbsolute(value) ||
    normalized === ".." ||
    normalized.startsWith("../") ||
    normalized !== value
  ) {
    throw new RegistryAdapterError(
      "artifact_conflict",
      `Invalid ${label} path: ${value}`,
    );
  }
}

function validateAndRewriteImports(options: {
  content: string;
  source: string;
  mappedSources: ReadonlySet<string>;
  target: string;
  targetBySource: ReadonlyMap<string, string>;
  mappedTargets: ReadonlySet<string>;
  declaredDependencies: ReadonlySet<string>;
}): string {
  const sourceFile = ts.createSourceFile(
    options.source,
    options.content,
    ts.ScriptTarget.Latest,
    true,
    options.source.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const replacements: Array<{ start: number; end: number; value: string }> = [];

  rejectUnsupportedModuleLoads(sourceFile, options.source);

  for (const statement of sourceFile.statements) {
    const moduleSpecifier = getModuleSpecifier(statement);
    if (!moduleSpecifier) continue;

    const specifier = moduleSpecifier.text;
    const replacement = IMPORT_REWRITES.get(specifier);
    if (replacement) {
      replacements.push({
        start: moduleSpecifier.getStart(sourceFile) + 1,
        end: moduleSpecifier.getEnd() - 1,
        value: replacement,
      });
      continue;
    }

    if (specifier.startsWith(".")) {
      const importedSource = resolveMappedRelativeImport(
        options.source,
        specifier,
        options.mappedSources,
      );
      if (!importedSource) {
        throw new RegistryAdapterError(
          "relative_import_not_mapped",
          `${options.source} imports ${specifier}, which is outside the explicit Registry Item map.`,
        );
      }
      const importedTarget = options.targetBySource.get(importedSource);
      if (
        importedTarget &&
        resolveMappedRelativeImport(
          options.target,
          specifier,
          options.mappedTargets,
        ) !== importedTarget
      ) {
        replacements.push({
          start: moduleSpecifier.getStart(sourceFile) + 1,
          end: moduleSpecifier.getEnd() - 1,
          value: `@/${importedTarget.replace(/\.tsx?$/, "").replace(/\/index$/, "")}`,
        });
      }
      continue;
    }

    if (!options.declaredDependencies.has(packageName(specifier))) {
      throw new RegistryAdapterError(
        "bad_import",
        `${options.source} imports undeclared dependency ${specifier}.`,
      );
    }
  }

  let output = options.content;
  for (const replacement of replacements.sort((a, b) => b.start - a.start)) {
    output = `${output.slice(0, replacement.start)}${replacement.value}${output.slice(replacement.end)}`;
  }

  if (output.includes("@workspace/")) {
    throw new RegistryAdapterError(
      "bad_import",
      `${options.source} leaves a forbidden workspace import in generated output.`,
    );
  }

  return output;
}

function getDeclaredDependencies(
  mappings: readonly SourceMapping[],
): ReadonlyMap<SourceMapping["item"], ReadonlySet<string>> {
  const registry = createExpectedRegistry(mappings);
  return new Map(
    registry.items.map((item) => [
      item.name,
      new Set([
        ...("dependencies" in item ? item.dependencies : []),
        ...HOST_EXTERNAL_IMPORTS,
      ]),
    ]),
  );
}

function packageName(specifier: string): string {
  if (!specifier.startsWith("@")) return specifier.split("/")[0] ?? specifier;
  return specifier.split("/").slice(0, 2).join("/");
}

function rejectUnsupportedModuleLoads(
  sourceFile: ts.SourceFile,
  source: string,
): void {
  const visit = (node: ts.Node): void => {
    if (ts.isImportEqualsDeclaration(node)) {
      throw new RegistryAdapterError(
        "bad_import",
        `${source} uses unsupported import-equals syntax.`,
      );
    }
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === "require"))
    ) {
      throw new RegistryAdapterError(
        "bad_import",
        `${source} uses an unsupported dynamic module load.`,
      );
    }
    ts.forEachChild(node, visit);
  };

  ts.forEachChild(sourceFile, visit);
}

function validateStagedImports(artifacts: readonly PlannedArtifact[]): void {
  const stagedFiles = new Set(artifacts.map((artifact) => artifact.staged));

  for (const artifact of artifacts) {
    const sourceFile = ts.createSourceFile(
      artifact.staged,
      artifact.content,
      ts.ScriptTarget.Latest,
      true,
      artifact.staged.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );

    for (const statement of sourceFile.statements) {
      const moduleSpecifier = getModuleSpecifier(statement);
      if (!moduleSpecifier?.text.startsWith(".")) continue;
      if (
        !resolveMappedRelativeImport(
          artifact.staged,
          moduleSpecifier.text,
          stagedFiles,
        )
      ) {
        throw new RegistryAdapterError(
          "relative_import_not_mapped",
          `${artifact.staged} imports ${moduleSpecifier.text}, which is unresolved in staged output.`,
        );
      }
    }
  }
}

function getModuleSpecifier(
  statement: ts.Statement,
): ts.StringLiteral | undefined {
  if (
    ts.isImportDeclaration(statement) &&
    ts.isStringLiteral(statement.moduleSpecifier)
  ) {
    return statement.moduleSpecifier;
  }
  if (
    ts.isExportDeclaration(statement) &&
    statement.moduleSpecifier &&
    ts.isStringLiteral(statement.moduleSpecifier)
  ) {
    return statement.moduleSpecifier;
  }
  return undefined;
}

function resolveMappedRelativeImport(
  source: string,
  specifier: string,
  mappedSources: ReadonlySet<string>,
): string | undefined {
  const base = path.posix.normalize(
    path.posix.join(path.posix.dirname(source), specifier),
  );
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
  ];
  return candidates.find((candidate) => mappedSources.has(candidate));
}

function stableJson(value: unknown): string {
  return JSON.stringify(value);
}

function isMissingFileError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
