#!/usr/bin/env node
/**
 * Sprawdza kontrast podstawowych par kolorów motywu grafitowego.
 * Uruchomienie: npm run a11y:contrast
 */

const pairs = [
  ['tekst / karta', '#eceef1', '#1a1d21', 4.5],
  ['tekst pomocniczy / karta', '#c2c7ce', '#1a1d21', 4.5],
  ['muted / karta', '#8f969f', '#1a1d21', 4.5],
  ['akcent / karta', '#9aa3ad', '#1a1d21', 4.5],
  ['muted / tło', '#8f969f', '#0b0c0e', 4.5],
  ['tekst / powierzchnia 2', '#eceef1', '#22262b', 4.5],
  ['błąd / karta', '#cf6f6f', '#1a1d21', 4.5],
  ['złoto / karta', '#c0a878', '#1a1d21', 4.5],
  ['akcent / powierzchnia 2', '#9aa3ad', '#22262b', 4.5],
];

const channel = value => {
  const normalized = value / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
};

const luminance = hex => {
  const value = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(index => Number.parseInt(value.slice(index, index + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

const ratio = (foreground, background) => {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

let failed = false;
for (const [name, foreground, background, minimum] of pairs) {
  const value = ratio(foreground, background);
  const ok = value >= minimum;
  if (!ok) failed = true;
  console.log(`${ok ? 'OK ' : 'FAIL'} ${name.padEnd(28)} ${value.toFixed(2)}:1 (min ${minimum}:1)`);
}

if (failed) {
  process.exitCode = 1;
}
