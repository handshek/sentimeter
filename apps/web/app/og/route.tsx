import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { Activity } from "lucide-react";
import { renderToReadableStream } from "react-dom/server.edge";
import { OG_SIZE, ogCardText } from "@/lib/og";

// Link-preview card for every public page: /og?title=…&description=…
// Colours are the site's dark theme (globals.css `.dark`), written as hex
// because Satori does not read oklch.
const BACKGROUND = "#0a0a0a";
const FOREGROUND = "#fafafa";
const MUTED = "#a1a1a1";
const BORDER = "rgba(255, 255, 255, 0.12)";
const PRIMARY = "#9296ff";

function font(file: string) {
  return readFile(join(process.cwd(), "assets/fonts/og", file));
}

function titleSize(title: string) {
  if (title.length <= 40) return 80;
  if (title.length <= 64) return 64;
  return 52;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const { title, description } = ogCardText({
    title: searchParams.get("title"),
    description: searchParams.get("description"),
  });
  const [regular, semibold, mark] = await Promise.all([
    font("Geist-Regular.ttf"),
    font("Geist-SemiBold.ttf"),
    new Response(
      await renderToReadableStream(
        <Activity size={44} strokeWidth={1.75} color={PRIMARY} />,
      ),
    ).text(),
  ]);

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 72,
        background: BACKGROUND,
        color: FOREGROUND,
        border: `1px solid ${BORDER}`,
        fontFamily: "Geist",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {/* Same glyph as app/icon.tsx, as an image because Satori does not expand Lucide's forwardRef. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders to PNG, not a page. */}
        <img
          src={`data:image/svg+xml;base64,${Buffer.from(mark).toString("base64")}`}
          width={44}
          height={44}
          alt=""
        />
        <div
          style={{
            fontSize: 30,
            fontWeight: 600,
            letterSpacing: "-0.02em",
          }}
        >
          Sentimeter
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <div
          style={{
            fontSize: titleSize(title),
            fontWeight: 600,
            lineHeight: 1.08,
            letterSpacing: "-0.04em",
            textWrap: "balance",
            wordBreak: "break-word",
            lineClamp: 3,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 36,
            lineHeight: 1.35,
            color: MUTED,
            textWrap: "balance",
            wordBreak: "break-word",
            lineClamp: 2,
          }}
        >
          {description}
        </div>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: "Geist", data: regular, weight: 400, style: "normal" },
        { name: "Geist", data: semibold, weight: 600, style: "normal" },
      ],
    },
  );
}
