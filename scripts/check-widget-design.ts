import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import {
  listRepoFiles,
  rawColor,
  paletteColor,
  solidColor,
} from "./guard-utils";

type DesignRule =
  | "widget/raw-color"
  | "widget/palette-color"
  | "widget/raw-control"
  | "widget/raw-shape"
  | "widget/motion"
  | "widget/title-type"
  | "widget/focus-motion"
  | "widget/face-pick";

export type WidgetDesignFinding = {
  file: string;
  line: number;
  rule: DesignRule;
  message: string;
};

const arbitraryShape =
  /(?:^|[\s:!])(?:rounded(?:-[trblse]{1,2})?|(?:inset-)?shadow)-\[([^\]]+)\]/g;
const primitiveControls: Record<string, string> = {
  button: "Button",
  textarea: "Textarea",
  input: "Input",
  label: "Label",
};

function usesSemanticVariable(value: string) {
  return (
    value === "inherit" ||
    /^(?:[a-z-]+:)?(?:var\(--[\w-]+\)|--[\w-]+)$/.test(value)
  );
}

// A native radio and the label that holds it have no shadcn primitive that
// works on every base, so the emoji faces use them directly. A checkbox
// passes only when hidden inside a label that draws the whole option, as the
// reason rows and chips do; a visible checkbox is shadcn's Checkbox.
function inputTypes(node: ts.JsxOpeningLikeElement): string[] {
  for (const attribute of node.attributes.properties) {
    if (
      !ts.isJsxAttribute(attribute) ||
      attribute.name.getText() !== "type" ||
      attribute.initializer === undefined
    )
      continue;
    if (ts.isStringLiteral(attribute.initializer))
      return [attribute.initializer.text];
    const expression = ts.isJsxExpression(attribute.initializer)
      ? attribute.initializer.expression
      : undefined;
    if (
      expression &&
      ts.isConditionalExpression(expression) &&
      ts.isStringLiteral(expression.whenTrue) &&
      ts.isStringLiteral(expression.whenFalse)
    )
      return [expression.whenTrue.text, expression.whenFalse.text];
  }
  return [];
}

function isVisuallyHidden(node: ts.JsxOpeningLikeElement) {
  return node.attributes.properties.some(
    (attribute) =>
      ts.isJsxAttribute(attribute) &&
      attribute.name.getText() === "className" &&
      attribute.initializer !== undefined &&
      ts.isStringLiteral(attribute.initializer) &&
      /(?:^|\s)sr-only(?:\s|$)/.test(attribute.initializer.text),
  );
}

function isNativeRadio(node: ts.JsxOpeningLikeElement) {
  const types = inputTypes(node);
  if (types.length === 0) return false;
  if (types.every((type) => type === "radio")) return true;
  return (
    types.every((type) => type === "radio" || type === "checkbox") &&
    isVisuallyHidden(node) &&
    ts.isJsxElement(node.parent) &&
    node.parent.openingElement.tagName.getText() === "label"
  );
}

function labelsNativeRadio(node: ts.JsxOpeningLikeElement) {
  const element = node.parent;
  if (!ts.isJsxElement(element)) return false;
  return element.children.some(
    (child) =>
      ts.isJsxSelfClosingElement(child) &&
      child.tagName.getText() === "input" &&
      isNativeRadio(child),
  );
}

// Splits a class token into its variants and utility, ignoring colons inside
// brackets such as group-has-[[data-slot=x]:focus-visible]/name.
function classParts(token: string) {
  const variants: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < token.length; index++) {
    const char = token[index];
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && depth === 0) {
      variants.push(token.slice(start, index));
      start = index + 1;
    }
  }
  return { variants, utility: token.slice(start).replace(/^!|!$/g, "") };
}

function classTokens(value: string) {
  return value.split(/\s+/).filter(Boolean).map(classParts);
}

function lastName(expression: ts.Expression) {
  if (ts.isIdentifier(expression)) return expression.text;
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text;
  return "";
}

// Reads `variant === "card"`, `layout !== "inline"`, `inline` or `!inline` as
// the layout a class branch applies to.
function layoutTest(
  expression: ts.Expression,
): { layout: string; negated: boolean } | undefined {
  while (ts.isParenthesizedExpression(expression))
    expression = expression.expression;
  if (
    ts.isPrefixUnaryExpression(expression) &&
    expression.operator === ts.SyntaxKind.ExclamationToken
  ) {
    const inner = layoutTest(expression.operand);
    return inner && { layout: inner.layout, negated: !inner.negated };
  }
  if (ts.isBinaryExpression(expression)) {
    const operator = expression.operatorToken.kind;
    const equals = operator === ts.SyntaxKind.EqualsEqualsEqualsToken;
    if (!equals && operator !== ts.SyntaxKind.ExclamationEqualsEqualsToken)
      return undefined;
    const [subject, literal] = ts.isStringLiteral(expression.right)
      ? [expression.left, expression.right]
      : ts.isStringLiteral(expression.left)
        ? [expression.right, expression.left]
        : [undefined, undefined];
    if (subject && literal && /(?:variant|layout)$/i.test(lastName(subject)))
      return { layout: literal.text, negated: !equals };
    return undefined;
  }
  if (lastName(expression) === "inline")
    return { layout: "inline", negated: false };
  return undefined;
}

const titleSize = /^text-(?:xs|sm|base|lg|xl|[2-9]xl|\[[\d.]+(?:px|rem|em)\])$/;
const titleWeight =
  /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[\d+\])$/;

// Collects the className literals of a title part per layout branch.
function titleTypeByLayout(component: ts.Node) {
  const base: string[] = [];
  const branches = new Map<string, string[]>();
  const add = (label: string | undefined, text: string) => {
    if (label === undefined) base.push(text);
    else branches.set(label, [...(branches.get(label) ?? []), text]);
  };
  const name = (test: { layout: string; negated: boolean }, truthy: boolean) =>
    test.negated === truthy ? `not ${test.layout}` : test.layout;
  function walk(node: ts.Node, label: string | undefined) {
    if (ts.isConditionalExpression(node)) {
      const test = layoutTest(node.condition);
      if (test) {
        walk(node.whenTrue, label ?? name(test, true));
        walk(node.whenFalse, label ?? name(test, false));
        return;
      }
    }
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
    ) {
      const test = layoutTest(node.left);
      if (test) {
        walk(node.right, label ?? name(test, true));
        return;
      }
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      add(label, node.text);
      return;
    }
    ts.forEachChild(node, (child) => walk(child, label));
  }
  function findClassNames(node: ts.Node) {
    if (
      ts.isJsxAttribute(node) &&
      node.name.getText() === "className" &&
      node.initializer
    )
      walk(node.initializer, undefined);
    ts.forEachChild(node, findClassNames);
  }
  findClassNames(component);

  const effective = (texts: string[]) => {
    let size = "inherited size";
    let weight = "inherited weight";
    for (const { variants, utility } of classTokens(texts.join(" "))) {
      if (variants.length > 0) continue;
      if (titleSize.test(utility)) size = utility;
      if (titleWeight.test(utility)) weight = utility;
    }
    return `${size} ${weight}`;
  };
  const layouts = new Map<string, string>();
  for (const [label, texts] of branches)
    layouts.set(label, effective([...base, ...texts]));
  if (branches.size === 1) layouts.set("other layouts", effective(base));
  return layouts;
}

const focusVariant = /focus/;
const ringWidth = /^ring(?:-\d+|-\[[^\]]+\])?$/;
// shadcn primitives whose own classes transition box-shadow, so a focus ring
// drawn on them fades in unless the caller adds transition-none.
const ringTransitionPrimitives = new Set(["Textarea", "Input", "Button"]);

function isTestFile(file: string) {
  return /(?:^|\/)__tests__\/|[._](?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)test-setup\.[jt]s$/.test(
    file,
  );
}

export function inspectWidgetDesign(
  file: string,
  source: string,
): WidgetDesignFinding[] {
  const normalizedFile = file.replaceAll("\\", "/");
  if (isTestFile(normalizedFile)) {
    return [];
  }

  const parsed = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const findings: WidgetDesignFinding[] = [];

  function report(node: ts.Node, rule: DesignRule, message: string) {
    findings.push({
      file: normalizedFile,
      line:
        parsed.getLineAndCharacterOfPosition(node.getStart(parsed)).line + 1,
      rule,
      message,
    });
  }

  const paintOnlyProperties = new Set([
    "transform",
    "translate",
    "scale",
    "rotate",
    "opacity",
    "clip-path",
    "filter",
    "color",
    "background-color",
    "border-color",
    "outline-color",
    "box-shadow",
    "fill",
    "stroke",
  ]);
  const recipe = normalizedFile === "packages/widgets/src/design-system.ts";

  function inspectMotion(node: ts.Node, value: string) {
    const tokens = value.split(/\s+/);
    const layoutTransition = tokens.some(
      (token) =>
        /(?:^|:)transition-all!?$/.test(token) ||
        [...token.matchAll(/transition-\[([^\]]+)\]/g)].some((match) =>
          (match[1] ?? "")
            .split(/[,_]/)
            .some((property) => !paintOnlyProperties.has(property)),
        ),
    );
    const zoom = tokens.some((token) =>
      /(?:^|:)(?:zoom(?:-|$)|\[zoom:)/.test(token),
    );
    function parts(token: string) {
      const segments: string[] = [];
      let depth = 0;
      let start = 0;
      for (let index = 0; index < token.length; index++) {
        const char = token[index];
        if (char === "[" || char === "(") depth++;
        else if (char === "]" || char === ")") depth--;
        else if (char === ":" && depth === 0) {
          segments.push(token.slice(start, index));
          start = index + 1;
        }
      }
      return {
        variants: segments,
        utility: token.slice(start).replace(/^!|!$/g, ""),
      };
    }
    const classes = tokens.map(parts);
    const unreducedEntrance = classes.some(({ variants, utility }) => {
      if (!variants.includes("starting") || variants.includes("motion-reduce"))
        return false;
      const property = utility.match(
        /^-?(translate(?:-[xyz])?|scale(?:-[xyz])?)-/,
      )?.[1];
      if (!property) return false;
      const family = property.startsWith("scale") ? "scale" : "translate";
      const identity = family === "scale" ? "100" : "0";
      return !classes.some(
        (counterpart) =>
          counterpart.variants.includes("motion-reduce") &&
          counterpart.variants.includes("starting") &&
          counterpart.variants.every(
            (variant) =>
              variant === "motion-reduce" || variants.includes(variant),
          ) &&
          [
            `${family}-none`,
            `${family}-${identity}`,
            `${property}-${identity}`,
          ].includes(counterpart.utility),
      );
    });
    if (layoutTransition || zoom || unreducedEntrance)
      report(
        node,
        "widget/motion",
        "Avoid layout transitions and zoom; starting transforms need a motion-reduce counterpart.",
      );
  }

  // A focus ring split across two elements (each half clipped to its side)
  // must appear at once; a half that transitions box-shadow fades in late.
  function inspectFocusMotion(node: ts.Node, scope: ts.Node, value: string) {
    const classes = classTokens(value);
    const split =
      classes.some(
        ({ variants, utility }) =>
          variants.some((variant) => focusVariant.test(variant)) &&
          utility.startsWith("[clip-path:"),
      ) &&
      classes.some(
        ({ variants, utility }) =>
          variants.some((variant) => focusVariant.test(variant)) &&
          ringWidth.test(utility),
      );
    if (!split) return;
    const still = classes.some(
      ({ variants, utility }) =>
        variants.length === 0 && utility === "transition-none",
    );
    if (still) return;
    const element =
      ts.isJsxAttribute(scope) && ts.isJsxAttributes(scope.parent)
        ? scope.parent.parent
        : undefined;
    const primitive =
      element !== undefined &&
      ringTransitionPrimitives.has(element.tagName.getText(parsed));
    const transitionsShadow = classes.some(
      ({ variants, utility }) =>
        !variants.includes("motion-reduce") &&
        (/^transition(?:-all|-shadow)?$/.test(utility) ||
          /^transition-\[[^\]]*(?:box-shadow|shadow|all)[^\]]*\]$/.test(
            utility,
          )),
    );
    if (primitive || transitionsShadow)
      report(
        node,
        "widget/focus-motion",
        "A focus ring split across elements must appear at once; add transition-none.",
      );
  }

  const motionScopes = new Set<ts.Node>();

  function inspectLiteral(node: ts.Node, value: string) {
    let scope = node;
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (
        ts.isJsxAttribute(parent) ||
        ts.isPropertyAssignment(parent) ||
        ts.isVariableDeclaration(parent)
      ) {
        scope = parent;
        break;
      }
      if (ts.isSourceFile(parent)) break;
    }
    if (!motionScopes.has(scope)) {
      motionScopes.add(scope);
      const values: string[] = [];
      const collect = (child: ts.Node) => {
        if (ts.isStringLiteralLike(child) || ts.isTemplateLiteralToken(child))
          values.push(child.text);
        ts.forEachChild(child, collect);
      };
      collect(scope);
      inspectMotion(node, values.join(" "));
      inspectFocusMotion(node, scope, values.join(" "));
    }
    if (recipe) return;
    // A literal is fine as the fallback of a host variable shadcn doesn't
    // define, such as var(--success, oklch(...)).
    const withoutFallbacks = value.replace(
      /var\(--[\w-]+,(?:[^()]|\([^()]*\))*\)/g,
      "",
    );
    if (rawColor.test(withoutFallbacks)) {
      report(
        node,
        "widget/raw-color",
        "Use a semantic feedback style; define palette values in design-system.ts.",
      );
    }
    if (paletteColor.test(value) || solidColor.test(value)) {
      report(
        node,
        "widget/palette-color",
        "Use a host or feedback semantic color instead of a Tailwind palette color.",
      );
    }
    if (
      [...value.matchAll(arbitraryShape)].some(
        (match) => !usesSemanticVariable(match[1] ?? ""),
      )
    ) {
      report(
        node,
        "widget/raw-shape",
        "Use feedbackStyles or a semantic variable; define radius and shadow values in design-system.ts.",
      );
    }
  }

  function inspectTitle(component: ts.Node, name: ts.Node) {
    const layouts = titleTypeByLayout(component);
    if (new Set(layouts.values()).size < 2) return;
    const summary = [...layouts]
      .map(([layout, type]) => `${layout}: ${type}`)
      .join("; ");
    report(
      name,
      "widget/title-type",
      `Give every layout's title one size and weight (${summary}).`,
    );
  }

  // A picked choice shows a neutral tint; primary belongs to Send and focus.
  function inspectFacePick(element: ts.JsxOpeningLikeElement) {
    const slot = element.attributes.properties.find(
      (attribute) =>
        ts.isJsxAttribute(attribute) &&
        attribute.name.getText(parsed) === "data-slot" &&
        attribute.initializer !== undefined &&
        ts.isStringLiteral(attribute.initializer) &&
        /-(face|choice)$/.test(attribute.initializer.text),
    );
    if (!slot) return;
    const subtree = ts.isJsxOpeningElement(element) ? element.parent : element;
    let primaryPick = false;
    const collect = (child: ts.Node) => {
      if (
        ts.isJsxAttribute(child) &&
        child.name.getText(parsed) === "className" &&
        child.initializer
      ) {
        const values: string[] = [];
        const literals = (inner: ts.Node) => {
          if (ts.isStringLiteralLike(inner) || ts.isTemplateLiteralToken(inner))
            values.push(inner.text);
          ts.forEachChild(inner, literals);
        };
        literals(child.initializer);
        primaryPick ||= classTokens(values.join(" ")).some(
          ({ variants, utility }) =>
            variants.some((variant) => /checked/.test(variant)) &&
            /^(?:bg|text|border|ring|fill|stroke)-primary(?:\/|$|-)/.test(
              utility,
            ),
        );
      }
      ts.forEachChild(child, collect);
    };
    collect(subtree);
    if (primaryPick)
      report(
        element,
        "widget/face-pick",
        "Show a picked choice with a neutral tint such as has-checked:bg-foreground/10, not the primary color.",
      );
  }

  function visit(node: ts.Node) {
    if (
      ts.isFunctionDeclaration(node) &&
      node.name &&
      /Title$/.test(node.name.text)
    ) {
      inspectTitle(node, node.name);
    }
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      /Title$/.test(node.name.text) &&
      node.initializer &&
      (ts.isArrowFunction(node.initializer) ||
        ts.isFunctionExpression(node.initializer))
    ) {
      inspectTitle(node.initializer, node.name);
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      inspectFacePick(node);
      const tag = node.tagName.getText(parsed);
      const primitive = Object.hasOwn(primitiveControls, tag)
        ? primitiveControls[tag]
        : undefined;
      const nativeRadio =
        (tag === "input" && isNativeRadio(node)) ||
        (tag === "label" && labelsNativeRadio(node));
      if (primitive && !recipe && !nativeRadio) {
        report(
          node,
          "widget/raw-control",
          `Use the installed shadcn ${primitive} primitive.`,
        );
      }
    }

    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      inspectLiteral(node, node.text);
    }

    if (ts.isPropertyAssignment(node)) {
      const name = node.name.getText(parsed).replaceAll(/["']/g, "");
      if (name === "zoom") {
        report(node, "widget/motion", "Avoid zoom in installed widgets.");
      }
      if (!recipe && (name === "borderRadius" || name === "boxShadow")) {
        const value = node.initializer;
        if (
          ts.isNumericLiteral(value) ||
          (ts.isStringLiteralLike(value) &&
            !usesSemanticVariable(value.text) &&
            value.text !== "none" &&
            value.text !== "inherit")
        ) {
          report(
            node,
            "widget/raw-shape",
            "Use a semantic radius or shadow variable from design-system.ts.",
          );
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(parsed);
  return findings;
}

export function checkWidgetDesign(repoRoot: string): WidgetDesignFinding[] {
  return listRepoFiles(repoRoot, ["packages/widgets/src"])
    .filter((file) => /\.[cm]?[jt]sx?$/.test(file))
    .flatMap((file) =>
      inspectWidgetDesign(file, readFileSync(join(repoRoot, file), "utf8")),
    );
}

if (import.meta.main) {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const findings = checkWidgetDesign(repoRoot);

  for (const finding of findings) {
    console.error(
      `${finding.file}:${finding.line} ${finding.rule}: ${finding.message}`,
    );
  }

  if (findings.length > 0) {
    console.error(
      `Widget design check failed with ${findings.length} finding(s).`,
    );
    process.exitCode = 1;
  } else {
    console.log("Widget design rules pass.");
  }
}
