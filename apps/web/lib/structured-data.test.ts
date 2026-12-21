import { expect, test } from "bun:test";
import { homeStructuredData, jsonLd } from "./structured-data";

test("the home page publishes a WebSite and the open-source code", () => {
  const graph = homeStructuredData()["@graph"];
  expect(graph.map((node) => node["@type"])).toEqual([
    "WebSite",
    "SoftwareSourceCode",
  ]);
  expect(graph[1]!.codeRepositoryUrl).toBe(
    "https://github.com/handshek/sentimeter",
  );
});

test("JSON-LD cannot close its script tag", () => {
  expect(jsonLd({ name: "</script><b>" })).not.toContain("<");
});
