const units: Record<string, string> = {
  cm: "sentimeter",
  mm: "milimeter",
  km: "kilometer",
  m: "meter",
};

// Keep the notation in captions and the transcript. Speech engines can skip
// symbols or switch language in the middle of an Indonesian sentence.
export function spokenCaption(text: string): string {
  return text
    .replace(/(\d)\s*π/g, "$1 kali π")
    .replace(/π\s*r\b/g, "pi kali er")
    .replace(/π/g, " pi ")
    .replace(/\b(cm|mm|km|m)(?=[²³]|\^[23])/g, (_, unit: string) => units[unit])
    .replace(/²|\^2\b/g, " kuadrat")
    .replace(/³|\^3\b/g, " kubik")
    .replace(/(\d)\s*[x×]\s*(?=\d|pi\b)/g, "$1 kali ")
    .replace(/(pi)\s+x\s+(?=\d)/g, "$1 kali ")
    .replace(/×|\s\*\s/g, " kali ")
    .replace(/(\d)\s*–\s*(?=\d)/g, "$1 sampai ")
    .replace(/(\d)\s+-\s+(?=\d)/g, "$1 dikurangi ")
    .replace(/(\d)\s*\+\s*(?=\d)/g, "$1 ditambah ")
    .replace(/([\d)])\s*\/\s*(?=\d)/g, "$1 per ")
    .replace(/\s\/\s/g, " dibagi ")
    .replace(/(\d)\s*>\s*(?=\d)/g, "$1 lebih besar dari ")
    .replace(/(\d)\s*<\s*(?=\d)/g, "$1 lebih kecil dari ")
    .replace(/(?<![<>=!])=(?!=|>)/g, " sama dengan ")
    .replace(/\s+/g, " ")
    .trim();
}

type Scene = { caption: string; example?: string };

export function sceneText(frame: Scene): string {
  return frame.example
    ? frame.caption + " Contoh. " + frame.example
    : frame.caption;
}

export function spokenScene(frame: Scene): string {
  return spokenCaption(sceneText(frame));
}
