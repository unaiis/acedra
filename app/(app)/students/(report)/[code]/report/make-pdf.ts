import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import type { Section } from "@/lib/report";

type Content = { name: string; about: string; sections: Section[]; foot: string };

const ink = rgb(0.094, 0.094, 0.094);
const soft = rgb(0.318, 0.318, 0.318);
const purple = rgb(0.459, 0.329, 0.722);
const [width, height, margin] = [595.28, 841.89, 56]; // A4

async function getFont(name: string) {
  const answer = await fetch(`/fonts/${name}.ttf`);
  if (!answer.ok) throw new Error(`Font ${name}: ${answer.status}`);
  return answer.arrayBuffer();
}

/** The report as an A4 PDF. Real text, so a parent can search it and a screen reader can read it. */
export async function makePdf({ name, about, sections, foot }: Content): Promise<{ bytes: Uint8Array<ArrayBuffer> } | { cannotWrite: string }> {
  const files = await Promise.all([getFont("outfit-regular"), getFont("outfit-medium")]);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Joined letters such as "ti" would be copied out of the PDF wrongly.
  const features = { liga: false, dlig: false, clig: false };
  const [regular, medium] = await Promise.all(files.map((file) => pdf.embedFont(file, { features })));

  const known = new Set(regular.getCharacterSet());
  const unknown = [name, about, foot, ...sections.flatMap((row) => [row.title, ...row.lines])]
    .flatMap((text) => [...text.replace(/\s/g, "")])
    .find((letter) => !known.has(letter.codePointAt(0)!));
  if (unknown) return { cannotWrite: unknown };

  pdf.setTitle(`Progress report: ${name}`, { showInWindowTitleBar: true });
  pdf.setAuthor("Acedra");
  pdf.setLanguage("en-IN");

  let page = pdf.addPage([width, height]);
  let y = height - margin;
  function write(text: string, { font = regular, size = 11, color = ink, line = size * 1.45 }: { font?: PDFFont; size?: number; color?: typeof ink; line?: number }) {
    for (const row of wrap(text, font, size)) {
      if (y - line < margin) {
        page = pdf.addPage([width, height]);
        y = height - margin;
      }
      y -= line;
      page.drawText(row, { x: margin, y: y + line * 0.28, font, size, color });
    }
  }

  write("Acedra · Progress report", { font: medium, color: purple });
  y -= 16;
  write(name, { font: medium, size: 22 });
  y -= 8;
  write(about, { color: soft });
  for (const { title, lines } of sections) {
    y -= 16;
    // A title never stays alone at the bottom of a page.
    if (y - 40 < margin) {
      page = pdf.addPage([width, height]);
      y = height - margin;
    }
    write(title, { font: medium, color: soft });
    for (const text of lines) write(text, {});
  }
  y -= 20;
  write(foot, { color: soft, size: 10 });
  return { bytes: (await pdf.save()) as Uint8Array<ArrayBuffer> };
}

/** Splits a text into lines that fit the page. A word longer than a line is cut. */
function wrap(text: string, font: PDFFont, size: number) {
  const space = width - margin * 2;
  const fits = (part: string) => font.widthOfTextAtSize(part, size) <= space;
  const rows = [""];
  for (const word of text.split(/\s+/)) {
    const joined = rows.at(-1) ? `${rows.at(-1)} ${word}` : word;
    if (fits(joined)) {
      rows[rows.length - 1] = joined;
      continue;
    }
    if (rows.at(-1)) rows.push("");
    for (const letter of word) {
      if (fits(rows.at(-1) + letter)) rows[rows.length - 1] += letter;
      else rows.push(letter);
    }
  }
  return rows;
}
