import {foldText} from "@/lib/utils";

// Folds each character separately so the match in the folded text maps back to the original.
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
  const chars = [...text];
  const origin: number[] = [];
  let folded = "";

  chars.forEach((char, index) => {
    for (const piece of fold(char)) {
      folded += piece;
      origin.push(index);
    }
  });
  const at = needle ? folded.indexOf(needle) : -1;

  if (at === -1) return text;
  const start = origin[at];
  const end = origin[at + needle.length - 1] + 1;

  return (
    <>
      {chars.slice(0, start).join("")}
      <mark className="bg-transparent font-semibold text-inherit underline underline-offset-2">
        {chars.slice(start, end).join("")}
      </mark>
      {chars.slice(end).join("")}
    </>
  );
}
