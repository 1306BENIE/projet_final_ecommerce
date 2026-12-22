// Export CSV pour Excel en français : séparateur « ; », décimales « , », BOM
// UTF-8 (accents corrects à l'ouverture).
import { minorToInput } from "./money";

// Une cellule qui commence par = + - @ serait exécutée comme une formule par le
// tableur (injection CSV) : on la préfixe d'une apostrophe. Un nombre pur
// (« -2,50 ») n'est pas une formule : il reste un nombre pour le tableur.
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?\d+(,\d+)?$/;

const cell = (value) => {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && FORMULA_START.test(text) && !PLAIN_NUMBER.test(text)) text = `'${text}`;
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// columns : [{ label, value: (row) => ... }]
export const toCsv = (columns, rows) =>
  [columns.map((c) => cell(c.label)).join(";"), ...rows.map((row) => columns.map((c) => cell(c.value(row))).join(";"))].join(
    "\r\n"
  );

// Montant en unités mineures → « 129,90 » (sans symbole, pour les calculs dans le tableur).
export const csvMoney = (minor) => minorToInput(minor);

// Nombre décimal → « 66,7 ».
export const csvDecimal = (value) => (value === null || value === undefined ? "" : String(value).replace(".", ","));

export const downloadCsv = (filename, csv) => {
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
