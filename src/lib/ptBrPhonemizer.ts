const UNITS = [
  'zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove',
  'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove',
];

const TENS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const HUNDREDS = [
  '', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos',
  'seiscentos', 'setecentos', 'oitocentos', 'novecentos',
];

function intToPortuguese(n: number): string {
  if (!Number.isFinite(n) || n < 0) return String(n);
  if (n < 20) return UNITS[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? TENS[t] : `${TENS[t]} e ${UNITS[u]}`;
  }
  if (n === 100) return 'cem';
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0 ? HUNDREDS[h] : `${HUNDREDS[h]} e ${intToPortuguese(rem)}`;
  }
  if (n < 10000) {
    const th = Math.floor(n / 1000);
    const rem = n % 1000;
    const prefix = th === 1 ? 'mil' : `${UNITS[th]} mil`;
    if (rem === 0) return prefix;
    return rem < 100 || rem % 100 === 0 ? `${prefix} e ${intToPortuguese(rem)}` : `${prefix} ${intToPortuguese(rem)}`;
  }
  return String(n).split('').map((d) => UNITS[Number(d)] || d).join(' ');
}

const ACRONYMS: Array<[RegExp, string]> = [
  [/\bISTQB\b/g, 'i ésse tê quê bê'],
  [/\bCTFL\b/g, 'cê tê éfe éle'],
  [/\bSDLC\b/g, 'ésse dê éle cê'],
  [/\bATDD\b/g, 'á tê dê dê'],
  [/\bCI\/CD\b/gi, 'cê i cê dê'],
  [/\bI\/O\b/g, 'í ô'],
  [/\bBDD\b/g, 'bê dê dê'],
  [/\bTDD\b/g, 'tê dê dê'],
  [/\bTTS\b/g, 'tê tê ésse'],
  [/\bAPI\b/g, 'á pê í'],
  [/\bSQL\b/g, 'ésse quê éle'],
  [/\bQA\b/g, 'quê á'],
  [/\bUI\b/g, 'ú í'],
  [/\bUX\b/g, 'ú xis'],
  [/\bPDF\b/g, 'pê dê éfe'],
  [/\bISO\b/g, 'ízo'],
  [/\bIEEE\b/g, 'i três és'],
  [/\bBVA\b/g, 'bê vê á'],
  [/\bEP\b/g, 'ê pê'],
  [/\bPERT\b/g, 'pérti'],
  [/\bSMART\b/g, 'ismárti'],
  [/\bINVEST\b/g, 'invésti'],
  [/\bSLAs?\b/g, 'ésse éle á'],
  [/\bMVP\b/g, 'ême vê pê'],
  [/\bIDE\b/g, 'i dê é'],
  [/\bHTML\b/g, 'agá tê ême éle'],
  [/\bCSS\b/g, 'cê ésse ésse'],
  [/\bJSON\b/g, 'jêisôn'],
  [/\bURL\b/g, 'ú érre éle'],
  [/\bSAST\b/g, 'sásti'],
  [/\bDAST\b/g, 'dásti'],
  [/\bROI\b/g, 'rói'],
  [/\bDEV\b/g, 'dévi'],
];

const PTBR_ABBREVIATIONS: Array<[RegExp, string]> = [
  [/\bp\.?\s*ex\.?(?=\s|,|;|$)/gi, 'por exemplo'],
  [/\bex\.:/gi, 'por exemplo:'],
  [/\bex\.(?=\s|,|;|$)/gi, 'por exemplo'],
  [/\betc\.(?=\s|,|;|$|\))/gi, 'etcétera'],
  [/\bobs\.:?/gi, 'observação:'],
  [/\bcap\.\s*(\d+)/gi, 'capítulo $1'],
  [/\bfig\.\s*(\d+)/gi, 'figura $1'],
  [/\bvs\.?(?=\s|$)/gi, 'versus'],
  [/\bn[º°]\s*/gi, 'número '],
];

export function normalizePtBrForSpeech(raw: string): string {
  let text = (raw || '')
    .replace(/\r\n?/g, '\n')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Strip bullet/numbered list prefix on the very first line
    .replace(/^\s*(?:[-+*•▪▫]+)\s+/, '')
    // Convert line breaks (headings / bullets / paragraphs) into natural sentence pauses
    .replace(/([^\s.,!?;:…—])\s*\n+\s*(?:[-+*•▪▫]+\s+)?/g, '$1. ')
    .replace(/\n+\s*(?:[-+*•▪▫]+\s+)?/g, ' ')
    .replace(/[`*_#>~•▪▫]/g, ' ')
    .replace(/\.{3,}/g, '…')
    .replace(/[«»„]/g, '"')
    .replace(/&/g, ' e ');

  for (const [pattern, spoken] of PTBR_ABBREVIATIONS) {
    text = text.replace(pattern, spoken);
  }

  for (const [pattern, spoken] of ACRONYMS) {
    text = text.replace(pattern, spoken);
  }

  // K1-K3 / K1–K4 taxonomy level ranges and individual levels
  text = text.replace(
    /\bK([1-4])\s*[-–—]\s*K([1-4])\b/g,
    (_, startLvl, endLvl) =>
      `cá ${intToPortuguese(Number(startLvl))} a cá ${intToPortuguese(Number(endLvl))}`
  );
  text = text.replace(/\bK([1-4])\b/g, (_, lvl) => `cá ${intToPortuguese(Number(lvl))}`);

  // Numeric ranges like 1-5 or 1–3
  text = text.replace(/(?<=\d)\s*[-–—]\s*(?=\d)/g, ' a ');

  // Spaced dashes -> natural pauses
  text = text.replace(/\s+[-–]\s+/g, ', ').replace(/\s+—\s+/g, ' — ');

  // Version numbers like v4.0.1 or 4.0.1
  text = text.replace(/\bv?(\d+)\.(\d+)\.(\d+)\b/gi, (_, a, b, c) => {
    return `${intToPortuguese(Number(a))} ponto ${intToPortuguese(Number(b))} ponto ${intToPortuguese(Number(c))}`;
  });

  // Slashes between words/items (after CI/CD and I/O)
  text = text.replace(/(?<=[A-Za-zÀ-ÖØ-öø-ÿ0-9])\s*\/\s*(?=[A-Za-zÀ-ÖØ-öø-ÿ0-9])/g, ' ou ');

  // Percentages
  text = text.replace(/(\d+(?:[.,]\d+)?)\s*%/g, '$1 por cento');

  // Decimal numbers like 4,5 or 4.0
  text = text.replace(/\b(\d+)[.,](\d+)\b/g, (_, intPart, decPart) => {
    const decWords = decPart.length === 1
      ? intToPortuguese(Number(decPart))
      : decPart.split('').map((d: string) => UNITS[Number(d)] || d).join(' ');
    return `${intToPortuguese(Number(intPart))} vírgula ${decWords}`;
  });

  // Standalone integers
  text = text.replace(/\b(\d{1,4})\b/g, (_, num) => intToPortuguese(Number(num)));

  return text
    .replace(/\s+([.,!?;:…])/g, '$1')
    .replace(/([.,!?;:…—])(?=[^\s.,!?;:…—)"”\]])/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ESPEAK_LOANWORD_MAP: Array<[RegExp, string | ((match: string) => string)]> = [
  [/\be-?mail\b/gi, 'imêiu'],
  [/\bwork\s+products?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'uórk próducts' : 'uórk próduct')],
  [/\buser\s+stor(?:y|ies)\b/gi, (m) => (m.toLowerCase().endsWith('ies') ? 'iúzer istóris' : 'iúzer istóri')],
  [/\bshift[-\s]+left\b/gi, 'xífiti léfiti'],
  [/\bshift[-\s]+right\b/gi, 'xífiti ráiti'],
  [/\bblack[-\s]+box\b/gi, 'bléqui bóks'],
  [/\bwhite[-\s]+box\b/gi, 'uáiti bóks'],
  [/\btestware\b/gi, 'téste uér'],
  [/\bsoftware\b/gi, 'sóftuér'],
  [/\bhardware\b/gi, 'rárduér'],
  [/\bfirmware\b/gi, 'fírmi uér'],
  [/\bwalkthroughs?\b/gi, 'uólk trú'],
  [/\bchecklists?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'tchéqui lístes' : 'tchéqui líste')],
  [/\bstakeholders?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'istêiqui rôuders' : 'istêiqui rôuder')],
  [/\bbacklog\b/gi, 'béqui lógui'],
  [/\bfeedbacks?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'fídi béquies' : 'fídi béqui')],
  [/\bdebugging\b/gi, 'debâguin'],
  [/\bdebug\b/gi, 'debâgui'],
  [/\bframeworks?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'frêimi uórks' : 'frêimi uórk')],
  [/\bpipelines?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'páipi láinis' : 'páipi láini')],
  [/\bsprints?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'ispríntis' : 'isprínti')],
  [/\bscrum\b/gi, 'iscrã'],
  [/\bkanban\b/gi, 'cãbã'],
  [/\bmindset\b/gi, 'máindi séti'],
  [/\bcharters?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'tchárters' : 'tchárter')],
  [/\boffline\b/gi, 'ófi láini'],
  [/\bonline\b/gi, 'ón láini'],
  [/\bdeploy\b/gi, 'deplói'],
  [/\bbuilds?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'bíldis' : 'bíldi')],
  [/\breleases?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'rilízis' : 'rilízi')],
  [/\blinters?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'línters' : 'línter')],
  [/\bmocks?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'móquis' : 'móqui')],
  [/\bstubs?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'istâbis' : 'istâbi')],
  [/\bdrivers?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'dráivers' : 'dráiver')],
  [/\bbugs?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'bâguis' : 'bâgui')],
  [/\bflashcards?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'fléxi cárdis' : 'fléxi cárdi')],
  [/\bdashboard\b/gi, 'déxi bórdi'],
  [/\bsyllabus\b/gi, 'sílabus'],
  [/\breviews?\b/gi, (m) => (m.toLowerCase().endsWith('s') ? 'riviús' : 'riviú')],
  [/\bsmoke\b/gi, 'ismôuki'],
  [/\bsanity\b/gi, 'séniti'],
  [/\btiming\b/gi, 'táimin'],
  [/\btimeout\b/gi, 'táimi áuti'],
  [/\bcache\b/gi, 'quéxi'],
  [/\blogin\b/gi, 'loguin'],
  [/\bworkflow\b/gi, 'uórk flôu'],
  [/\bperformance\b/gi, 'perfórmansi'],
  [/\btesting\b/gi, 'téstin'],
  [/\bpair\b/gi, 'pér'],
];

export function preparePtBrTextForEspeak(normalizedText: string): string {
  let text = normalizedText;
  for (const [pattern, replacement] of ESPEAK_LOANWORD_MAP) {
    if (typeof replacement === 'string') {
      text = text.replace(pattern, replacement);
    } else {
      text = text.replace(pattern, replacement);
    }
  }
  return text
    .replace(/(?<=[A-Za-zÀ-ÖØ-öø-ÿ])['’](?=[A-Za-zÀ-ÖØ-öø-ÿ])/g, '')
    .replace(/['’]/g, ' ')
    // Hyphenated compound words -> space separated (hyphen is not in Kokoro vocab)
    .replace(/(?<=[A-Za-zÀ-ÖØ-öø-ÿ])-(?=[A-Za-zÀ-ÖØ-öø-ÿ])/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ACCENTED_REGEX = /[áéíóúâêôãõà]/;
const VOWEL_REGEX = /[aeiouáéíóúâêôãõà]/;

function isVowel(ch: string | undefined): boolean {
  return !!ch && VOWEL_REGEX.test(ch);
}

const KS_WORDS = new Set([
  'táxi', 'taxis', 'fixo', 'fixa', 'fixos', 'fixas', 'fixação', 'anexo', 'anexa',
  'reflexo', 'reflexa', 'complexo', 'complexa', 'complexidade', 'fluxo', 'fluxos',
  'próximo', 'próxima', 'próximos', 'próximas', 'máximo', 'máxima', 'sintaxe',
  'léxico', 'tóxico', 'nexo', 'sexo', 'box', 'index', 'prefixo', 'sufixo',
]);

const KW_WORDS = new Set([
  'qualidade', 'quando', 'quanto', 'quase', 'quatro', 'quarenta', 'frequência',
  'frequente', 'sequência', 'consequência', 'adequado', 'adequada', 'adequação',
  'equação', 'equivalente', 'cinquenta', 'aquisição',
]);

function splitSyllables(word: string): string[] {
  const chars = [...word];
  const vowelIndices: number[] = [];

  for (let i = 0; i < chars.length; i++) {
    if (isVowel(chars[i])) {
      // Skip 'u' in silent 'qu' / 'gu' before e/i unless KW
      if (
        chars[i] === 'u' &&
        i > 0 &&
        (chars[i - 1] === 'q' || chars[i - 1] === 'g') &&
        (chars[i + 1] === 'e' || chars[i + 1] === 'i' || chars[i + 1] === 'é' || chars[i + 1] === 'í' || chars[i + 1] === 'ê') &&
        !KW_WORDS.has(word)
      ) {
        continue;
      }
      // Group diphthongs (vowel + i/u/o after a/e/o/ã/õ)
      const prev = vowelIndices[vowelIndices.length - 1];
      if (
        prev === i - 1 &&
        (chars[i] === 'i' || chars[i] === 'u' || (chars[i] === 'o' && chars[i - 1] === 'ã') || (chars[i] === 'e' && chars[i - 1] === 'õ')) &&
        !ACCENTED_REGEX.test(chars[i])
      ) {
        continue;
      }
      vowelIndices.push(i);
    }
  }

  if (vowelIndices.length <= 1) return [word];

  const boundaries = [0];
  for (let s = 0; s < vowelIndices.length - 1; s++) {
    const v1 = vowelIndices[s];
    const v2 = vowelIndices[s + 1];
    const cons = chars.slice(v1 + 1, v2).join('');
    let splitAt: number;

    if (cons.length === 0) {
      splitAt = v2;
    } else if (cons.length === 1) {
      splitAt = v1 + 1;
    } else if (cons.length === 2) {
      if (['ch', 'lh', 'nh', 'qu', 'gu'].includes(cons) || (/^[bcdfgptv][rl]$/.test(cons))) {
        splitAt = v1 + 1;
      } else {
        splitAt = v1 + 2;
      }
    } else {
      const lastTwo = cons.slice(-2);
      if (['ch', 'lh', 'nh'].includes(lastTwo) || /^[bcdfgptv][rl]$/.test(lastTwo)) {
        splitAt = v2 - 2;
      } else {
        splitAt = v2 - 1;
      }
    }
    boundaries.push(splitAt);
  }
  boundaries.push(chars.length);

  const syllables: string[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    syllables.push(chars.slice(boundaries[i], boundaries[i + 1]).join(''));
  }
  return syllables.filter(Boolean);
}

function findStressedSyllableIndex(syllables: string[], rawWord: string): number {
  if (syllables.length <= 1) return 0;

  for (let i = 0; i < syllables.length; i++) {
    if (/[áéíóúâêôà]/.test(syllables[i])) return i;
  }
  for (let i = 0; i < syllables.length; i++) {
    if (/[ãõ]/.test(syllables[i])) return i;
  }

  if (/(r|l|z|x|i|is|u|us|im|ins|um|uns)$/i.test(rawWord)) {
    return syllables.length - 1;
  }

  return Math.max(0, syllables.length - 2);
}

function phonemizeSyllable(
  syl: string,
  isStressed: boolean,
  isFirstWordSyl: boolean,
  isLastWordSyl: boolean,
  prevEndedWithVowel: boolean,
  nextStartsWithVowel: boolean,
  fullWord: string
): string {
  let out = '';
  const chars = [...syl];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];
    const next2 = chars[i + 2];
    const atStart = i === 0;
    const atEnd = i === chars.length - 1;

    // Digraphs
    if (ch === 'c' && next === 'h') {
      out += 'ʃ';
      i++;
      continue;
    }
    if (ch === 'l' && next === 'h') {
      out += 'ʎ';
      i++;
      continue;
    }
    if (ch === 'n' && next === 'h') {
      out += 'ɲ';
      i++;
      continue;
    }
    if (ch === 'r' && next === 'r') {
      out += 'ʁ';
      i++;
      continue;
    }
    if (ch === 's' && next === 's') {
      out += 's';
      i++;
      continue;
    }
    if (ch === 'q' && next === 'u') {
      if (next2 === 'e' || next2 === 'i' || next2 === 'é' || next2 === 'í' || next2 === 'ê') {
        out += KW_WORDS.has(fullWord) ? 'kw' : 'k';
      } else {
        out += 'kw';
      }
      i++;
      continue;
    }
    if (ch === 'g' && next === 'u') {
      if (next2 === 'e' || next2 === 'i' || next2 === 'é' || next2 === 'í' || next2 === 'ê') {
        out += 'ɡ';
      } else {
        out += 'ɡw';
      }
      i++;
      continue;
    }

    // Nasal diphthongs & vowels
    if (ch === 'ã' && next === 'o') {
      out += 'ɐ̃w̃';
      i++;
      continue;
    }
    if (ch === 'ã' && next === 'e') {
      out += 'ɐ̃j̃';
      i++;
      continue;
    }
    if (ch === 'õ' && next === 'e') {
      out += 'õj̃';
      i++;
      continue;
    }

    // Nasal coda vowel + m/n
    if (
      isVowel(ch) &&
      (next === 'm' || next === 'n') &&
      (i + 1 === chars.length - 1 || !isVowel(next2))
    ) {
      if (ch === 'a' || ch === 'â' || ch === 'á') out += 'ɐ̃';
      else if (ch === 'e' || ch === 'ê' || ch === 'é') {
        out += isLastWordSyl && i + 1 === chars.length - 1 ? 'ẽj̃' : 'ẽ';
      } else if (ch === 'i' || ch === 'í') out += 'ĩ';
      else if (ch === 'o' || ch === 'ô' || ch === 'ó') out += 'õ';
      else if (ch === 'u' || ch === 'ú') out += 'ũ';
      i++;
      continue;
    }

    // Consonants
    if (ch === 'h') continue;
    if (ch === 'ç') {
      out += 's';
      continue;
    }
    if (ch === 'c') {
      out += next && /[eéiíê]/.test(next) ? 's' : 'k';
      continue;
    }
    if (ch === 'g') {
      out += next && /[eéiíê]/.test(next) ? 'ʒ' : 'ɡ';
      continue;
    }
    if (ch === 'j') {
      out += 'ʒ';
      continue;
    }
    if (ch === 'r') {
      if (atStart && isFirstWordSyl) out += 'ʁ';
      else if (atEnd && isLastWordSyl) out += 'ʁ';
      else if (atEnd && !isLastWordSyl) out += 'ʁ';
      else out += 'ɾ';
      continue;
    }
    if (ch === 's') {
      if (atStart && !isFirstWordSyl && prevEndedWithVowel && isVowel(next)) {
        out += 'z';
      } else if (atEnd) {
        out += isLastWordSyl ? 's' : 's';
      } else {
        out += 's';
      }
      continue;
    }
    if (ch === 'z') {
      out += atEnd && isLastWordSyl ? 's' : 'z';
      continue;
    }
    if (ch === 'x') {
      if (KS_WORDS.has(fullWord)) out += 'ks';
      else if (isFirstWordSyl && atStart && chars.length > 1 && fullWord.startsWith('ex') && isVowel(next)) out += 'z';
      else if (fullWord.startsWith('ex') && !isFirstWordSyl && atStart && isVowel(next)) out += 'z';
      else out += 'ʃ';
      continue;
    }
    if (ch === 'l') {
      if (atEnd) out += 'w';
      else out += 'l';
      continue;
    }
    if (ch === 't') {
      if (next === 'i' || next === 'í' || (isLastWordSyl && !isStressed && next === 'e' && i + 1 === chars.length - 1)) {
        out += 'tʃ';
      } else {
        out += 't';
      }
      continue;
    }
    if (ch === 'd') {
      if (next === 'i' || next === 'í' || (isLastWordSyl && !isStressed && next === 'e' && i + 1 === chars.length - 1)) {
        out += 'dʒ';
      } else {
        out += 'd';
      }
      continue;
    }
    if (ch === 'w') {
      out += 'w';
      continue;
    }
    if (ch === 'y') {
      out += 'i';
      continue;
    }

    // Vowels
    if (ch === 'á' || ch === 'à') {
      out += 'a';
      continue;
    }
    if (ch === 'â') {
      out += 'ɐ';
      continue;
    }
    if (ch === 'ã') {
      out += 'ɐ̃';
      continue;
    }
    if (ch === 'é') {
      out += 'ɛ';
      continue;
    }
    if (ch === 'ê') {
      out += 'e';
      continue;
    }
    if (ch === 'í') {
      out += 'i';
      continue;
    }
    if (ch === 'ó') {
      out += 'ɔ';
      continue;
    }
    if (ch === 'ô') {
      out += 'o';
      continue;
    }
    if (ch === 'õ') {
      out += 'õ';
      continue;
    }
    if (ch === 'ú') {
      out += 'u';
      continue;
    }
    if (ch === 'a') {
      if (isLastWordSyl && !isStressed && (atEnd || (next === 's' && i + 1 === chars.length - 1))) {
        out += 'ɐ';
      } else {
        out += 'a';
      }
      continue;
    }
    if (ch === 'e') {
      if (isLastWordSyl && !isStressed && (atEnd || (next === 's' && i + 1 === chars.length - 1))) {
        out += 'i';
      } else if (!isStressed && isFirstWordSyl && atStart) {
        out += 'e';
      } else if (isStressed && next === 'i') {
        out += 'e';
      } else {
        out += isStressed ? 'ɛ' : 'e';
      }
      continue;
    }
    if (ch === 'i') {
      if (i > 0 && isVowel(chars[i - 1])) out += 'j';
      else out += 'i';
      continue;
    }
    if (ch === 'o') {
      if (isLastWordSyl && !isStressed && (atEnd || (next === 's' && i + 1 === chars.length - 1))) {
        out += 'u';
      } else if (i > 0 && isVowel(chars[i - 1])) {
        out += 'w';
      } else {
        out += isStressed ? 'ɔ' : 'o';
      }
      continue;
    }
    if (ch === 'u') {
      if (i > 0 && isVowel(chars[i - 1])) out += 'w';
      else out += 'u';
      continue;
    }

    // Remaining consonants (p, b, f, v, m, n, k, etc.)
    if ('pbfvmnk'.includes(ch)) {
      out += ch;
    } else if (nextStartsWithVowel && ch === 's') {
      out += 'z';
    }
  }

  return out;
}

function phonemizeWord(rawWord: string): string {
  const word = rawWord.toLowerCase().trim();
  if (!word) return '';

  // Common unstressed function words
  const functionWords: Record<string, string> = {
    o: 'u',
    os: 'us',
    a: 'ɐ',
    as: 'ɐs',
    e: 'i',
    de: 'dʒi',
    do: 'du',
    da: 'dɐ',
    dos: 'dus',
    das: 'dɐs',
    no: 'nu',
    na: 'nɐ',
    nos: 'nus',
    nas: 'nɐs',
    em: 'ẽj̃',
    um: 'ũ',
    uma: 'ˈumɐ',
    que: 'ki',
    se: 'si',
    por: 'puʁ',
    para: 'ˈpaɾɐ',
    com: 'kõ',
    como: 'ˈkomu',
    ou: 'ow',
    mas: 'mas',
    mais: 'majs',
    ao: 'aw',
    aos: 'aws',
    à: 'a',
    às: 'as',
    é: 'ˈɛ',
    são: 'ˈsɐ̃w̃',
  };
  if (functionWords[word]) return functionWords[word];

  const syllables = splitSyllables(word);
  const stressedIdx = findStressedSyllableIndex(syllables, word);

  return syllables
    .map((syl, idx) => {
      const prevSyl = idx > 0 ? syllables[idx - 1] : '';
      const nextSyl = idx < syllables.length - 1 ? syllables[idx + 1] : '';
      const prevEndedWithVowel = prevSyl.length > 0 && isVowel(prevSyl[prevSyl.length - 1]);
      const nextStartsWithVowel = nextSyl.length > 0 && isVowel(nextSyl[0]);
      const ipa = phonemizeSyllable(
        syl,
        idx === stressedIdx,
        idx === 0,
        idx === syllables.length - 1,
        prevEndedWithVowel,
        nextStartsWithVowel,
        word
      );
      return idx === stressedIdx && syllables.length > 1 ? `ˈ${ipa}` : ipa;
    })
    .join('');
}

export function phonemizePtBr(rawText: string): string {
  const normalized = preparePtBrTextForEspeak(normalizePtBrForSpeech(rawText));
  if (!normalized) return '';

  const tokens = normalized.match(/[A-Za-zÀ-ÖØ-öø-ÿ]+|[.,!?;:—…"“”()]+|\s+/g) || [];
  let result = '';

  for (const token of tokens) {
    if (/^\s+$/.test(token)) {
      result += ' ';
    } else if (/^[.,!?;:—…"“”()]+$/.test(token)) {
      result += token;
    } else {
      result += phonemizeWord(token);
    }
  }

  return applyMisakiEspeakRules(result);
}

// --- Authentic eSpeak-NG (pt-BR) + Misaki EspeakG2P mapping for Kokoro-82M ---
const PIPER_WASM_BASE =
  'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
const PIPER_PTBR_CONFIG_URL =
  'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx.json';

// Exact Kokoro-82M v1.0 tokenizer.json vocabulary characters (115 tokens)
const KOKORO_VOCAB_CHARS =
  '$;:,.!?—…"()“” \u0303ʣʥʦʨᵝꭧAIOQSTWYᵊabcdefhijklmnopqrstuvwxyzɑɐɒæβɔɕçɖðʤəɚɛɜɟɡɥɨɪʝɯɰŋɳɲɴøɸθœɹɾɻʁɽʂʃʈʧʊʋʌɣɤχʎʒʔˈˌːʰʲ↓→↗↘ᵻ';
const KOKORO_VOCAB_SET = new Set<string>(Array.from(KOKORO_VOCAB_CHARS));
const KOKORO_PUNCT_SPLIT_REGEX = /(\s*[;:,.!?—…"“”()]+\s*)+/g;

const clauseIpaCache = new Map<string, string>();
const MAX_CLAUSE_CACHE = 2000;

function setClauseCache(key: string, value: string) {
  if (clauseIpaCache.size >= MAX_CLAUSE_CACHE) {
    const oldestKey = clauseIpaCache.keys().next().value;
    if (oldestKey !== undefined) clauseIpaCache.delete(oldestKey);
  }
  clauseIpaCache.set(key, value);
}

let idToIpaMapPromise: Promise<Record<number, string>> | null = null;
let piperPhonemizerModPromise: Promise<{ createPiperPhonemize: any }> | null = null;
let phonemizeQueue: Promise<any> = Promise.resolve();

async function getIdToIpaMap(): Promise<Record<number, string>> {
  if (idToIpaMapPromise) return idToIpaMapPromise;

  idToIpaMapPromise = (async () => {
    let jsonText: string;
    try {
      const cache = await caches.open('ctfl-phonemizer');
      const cached = await cache.match(PIPER_PTBR_CONFIG_URL);
      if (cached) {
        jsonText = await cached.text();
      } else {
        const res = await fetch(PIPER_PTBR_CONFIG_URL);
        if (!res.ok) throw new Error('Failed to load pt-BR phoneme map');
        jsonText = await res.text();
        await cache.put(PIPER_PTBR_CONFIG_URL, new Response(jsonText, { headers: res.headers }));
      }
    } catch {
      const res = await fetch(PIPER_PTBR_CONFIG_URL);
      jsonText = await res.text();
    }

    const cfg = JSON.parse(jsonText);
    const map: Record<number, string> = {};
    for (const [ch, ids] of Object.entries<number[]>(cfg.phoneme_id_map || {})) {
      for (const id of ids) {
        map[id] = ch;
      }
    }
    return map;
  })();

  try {
    return await idToIpaMapPromise;
  } catch (err) {
    idToIpaMapPromise = null;
    throw err;
  }
}

async function getPiperPhonemizeFactory() {
  if (!piperPhonemizerModPromise) {
    const runtimeModuleUrl = ['/piper-wasm', 'piper_phonemize.js'].join('/');
    piperPhonemizerModPromise = import(/* @vite-ignore */ runtimeModuleUrl);
  }
  return piperPhonemizerModPromise;
}

const MISAKI_ESPEAK_MAP: Array<[string, string]> = [
  ['aɪ', 'I'],
  ['aʊ', 'W'],
  ['dʒ', 'ʤ'],
  ['dz', 'ʣ'],
  ['eɪ', 'A'],
  ['oʊ', 'O'],
  ['əʊ', 'Q'],
  ['s^s', 'S'],
  ['tʃ', 'ʧ'],
  ['ts', 'ʦ'],
  ['ɔɪ', 'Y'],
  ['ɫ', 'l'],
];

const ESPEAK_TO_KOKORO_CHAR_MAP: Record<string, string> = {
  'g': 'ɡ',
  'ɦ': 'h',
  'ʀ': 'ʁ',
  'ɱ': 'm',
  'ɬ': 'l',
  'ɭ': 'l',
  'ʟ': 'l',
  'ɘ': 'ə',
  'ɵ': 'o',
  'ʉ': 'u',
  'ʏ': 'i',
  'ɶ': 'œ',
  'ɞ': 'ɜ',
  'ʑ': 'ʒ',
  'ʐ': 'ʒ',
  'ʍ': 'w',
  'ˑ': 'ː',
  'ɓ': 'b',
  'ɗ': 'd',
  'ɠ': 'ɡ',
  'ɢ': 'ɡ',
  'ʛ': 'ɡ',
  'ʄ': 'ɟ',
  'ɺ': 'ɾ',
  'ⱱ': 'v',
  'ε': 'ɛ',
  'ɧ': 'ʃ',
  'ħ': 'h',
  'ʕ': '',
  'ˤ': '',
  '˞': '',
};

export function sanitizeForKokoroIpa(rawIpa: string): string {
  // Decompose any precomposed nasal vowels into vowel + U+0303 while preserving ç.
  // Non-vocab diacritics and markers are automatically filtered out via KOKORO_VOCAB_SET.
  const ps = rawIpa
    .replace(/ã/g, 'a\u0303')
    .replace(/õ/g, 'o\u0303')
    .replace(/ẽ/g, 'e\u0303')
    .replace(/ĩ/g, 'i\u0303')
    .replace(/ũ/g, 'u\u0303');

  let out = '';
  for (const ch of ps) {
    const mapped = ESPEAK_TO_KOKORO_CHAR_MAP[ch] ?? ch;
    for (const mCh of mapped) {
      if (KOKORO_VOCAB_SET.has(mCh)) {
        out += mCh;
      }
    }
  }

  return out.replace(/\s+/g, ' ').trim();
}

export function applyMisakiEspeakRules(rawIpa: string): string {
  let ps = rawIpa.replace(/\^/g, '');
  for (const [oldSeq, newSeq] of MISAKI_ESPEAK_MAP) {
    ps = ps.split(oldSeq).join(newSeq);
  }
  return sanitizeForKokoroIpa(ps);
}

function splitPreservingPunctuation(text: string): Array<{ isPunct: boolean; text: string }> {
  const parts: Array<{ isPunct: boolean; text: string }> = [];
  let lastIndex = 0;
  for (const match of text.matchAll(KOKORO_PUNCT_SPLIT_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      parts.push({ isPunct: false, text: text.slice(lastIndex, idx) });
    }
    if (match[0].length > 0) {
      parts.push({ isPunct: true, text: match[0] });
    }
    lastIndex = idx + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ isPunct: false, text: text.slice(lastIndex) });
  }
  return parts;
}

async function runBatchEspeakPhonemize(
  clauses: string[],
  idToIpa: Record<number, string>,
  createPiperPhonemize: any
): Promise<string[]> {
  if (clauses.length === 0) return [];

  const phonemeIdLists = await new Promise<number[][]>((resolve, reject) => {
    const collected: number[][] = [];
    let settled = false;
    let postCallTimer: ReturnType<typeof setTimeout> | null = null;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      if (postCallTimer) clearTimeout(postCallTimer);
      if (err) reject(err);
      else resolve(collected);
    };

    createPiperPhonemize({
      print: (data: string) => {
        if (settled) return;
        try {
          const parsed = JSON.parse(data);
          collected.push(Array.isArray(parsed.phoneme_ids) ? parsed.phoneme_ids : []);
          if (collected.length >= clauses.length) {
            finish();
          }
        } catch (err) {
          finish(err instanceof Error ? err : new Error(String(err)));
        }
      },
      printErr: (message: string) => {
        finish(new Error(message));
      },
      locateFile: (url: string) => {
        if (url.endsWith('.wasm')) return `${PIPER_WASM_BASE}.wasm`;
        if (url.endsWith('.data')) return `${PIPER_WASM_BASE}.data`;
        return url;
      },
    })
      .then((module: any) => {
        module.callMain([
          '-l',
          'pt-br',
          '--input',
          JSON.stringify(clauses.map((text) => ({ text }))),
          '--espeak_data',
          '/espeak-ng-data',
        ]);
        if (!settled) {
          if (collected.length >= clauses.length) {
            finish();
          } else {
            postCallTimer = setTimeout(() => {
              finish(
                collected.length === clauses.length
                  ? undefined
                  : new Error(`Phonemizer returned ${collected.length}/${clauses.length} items`)
              );
            }, 50);
          }
        }
      })
      .catch((err: any) => {
        finish(err instanceof Error ? err : new Error(String(err)));
      });
  });

  return phonemeIdLists.map((ids) => {
    const rawIpa = ids
      .filter((id) => id > 2)
      .map((id) => idToIpa[id] || '')
      .join('');
    return applyMisakiEspeakRules(rawIpa);
  });
}

export async function phonemizePtBrWithEspeak(rawText: string): Promise<string> {
  const normalized = preparePtBrTextForEspeak(normalizePtBrForSpeech(rawText));
  if (!normalized) return '';

  const segments = splitPreservingPunctuation(normalized);
  const uncachedClauses: string[] = [];
  const uncachedSeen = new Set<string>();

  for (const seg of segments) {
    if (seg.isPunct) continue;
    const clean = seg.text.trim();
    if (!clean || !/[A-Za-zÀ-ÖØ-öø-ÿ0-9]/.test(clean)) continue;
    if (!clauseIpaCache.has(clean) && !uncachedSeen.has(clean)) {
      uncachedSeen.add(clean);
      uncachedClauses.push(clean);
    }
  }

  if (uncachedClauses.length > 0) {
    const run = async () => {
      const [idToIpa, { createPiperPhonemize }] = await Promise.all([
        getIdToIpaMap(),
        getPiperPhonemizeFactory(),
      ]);
      const ipas = await runBatchEspeakPhonemize(uncachedClauses, idToIpa, createPiperPhonemize);
      uncachedClauses.forEach((clause, idx) => {
        if (ipas[idx]) {
          setClauseCache(clause, ipas[idx]);
        }
      });
    };

    try {
      const task = phonemizeQueue.then(run, run);
      phonemizeQueue = task.catch(() => undefined);
      await task;
    } catch (err) {
      console.warn('Fallback para fonemizador JS pt-BR:', err);
      return phonemizePtBr(rawText);
    }
  }

  let reassembled = '';
  for (const seg of segments) {
    if (seg.isPunct) {
      reassembled += seg.text;
    } else {
      const clean = seg.text.trim();
      if (!clean) continue;
      const ipa = clauseIpaCache.get(clean) || phonemizePtBr(clean);
      if (ipa) {
        const leadingSpace = /^\s/.test(seg.text) && !/\s$/.test(reassembled) ? ' ' : '';
        const trailingSpace = /\s$/.test(seg.text) ? ' ' : '';
        reassembled += `${leadingSpace}${ipa}${trailingSpace}`;
      }
    }
  }

  const finalIpa = sanitizeForKokoroIpa(reassembled);
  return finalIpa || phonemizePtBr(rawText);
}

