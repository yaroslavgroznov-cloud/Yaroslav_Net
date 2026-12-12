/** Делит абзац на видимую часть (первые n предложений) и остаток. Текст не меняется — только подача. */
export function split(text: string, n = 1): [string, string] {
  const parts = text.split(/(?<=[.!?][»”]?)\s+(?=[A-ZА-ЯІЇЄҐ«“])/u);
  return [parts.slice(0, n).join(" "), parts.slice(n).join(" ")];
}

/** `код` в строке словаря → <code>. Остальное экранируется. */
export function code(text: string): string {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc.replace(/`([^`]+)`/g, "<code>$1</code>");
}
