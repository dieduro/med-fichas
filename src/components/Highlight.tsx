import {foldText} from "@/lib/utils";

// Folds each character separately so a match in the folded text maps back to the original.
export function Highlight({
  text,
  query,
  fold = foldText,
}: {
  text: string;
  query: string;
  fold?: (value: string) => string;
}) {
  const needle = fold(query).trim();

  if (!needle) return text;
  const origin: number[] = [];
  let folded = "";

  [...text].forEach((char, index) => {
    for (const piece of fold(char)) {
      folded += piece;
      origin.push(index);
    }
  });
  const chars = [...text];
  const parts: React.ReactNode[] = [];
  let cursor = 0;

  for (
    let at = folded.indexOf(needle);
    at !== -1;
    at = folded.indexOf(needle, at + needle.length)
  ) {
    const start = origin[at];
    const end = origin[at + needle.length - 1] + 1;

    if (start < cursor) continue;
    parts.push(chars.slice(cursor, start).join(""));
    parts.push(
      <mark
        key={start}
        className="bg-transparent font-semibold text-inherit underline underline-offset-2"
      >
        {chars.slice(start, end).join("")}
      </mark>,
    );
    cursor = end;
  }
  if (!parts.length) return text;
  parts.push(chars.slice(cursor).join(""));

  return parts;
}
