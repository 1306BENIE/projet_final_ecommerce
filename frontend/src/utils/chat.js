// Formats des messages (heures et jours en français).

const timeFormat = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });
const shortDateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
const dayFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const sameDay = (a, b) => a.toDateString() === b.toDateString();

// Liste des conversations : "14:05" aujourd'hui, "22 déc." avant.
export const formatListDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return sameDay(date, new Date()) ? timeFormat.format(date) : shortDateFormat.format(date);
};

export const formatMessageTime = (value) => timeFormat.format(new Date(value));

// Séparateur de jour dans une conversation.
export const dayLabel = (value) => {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(date, today)) return "Aujourd'hui";
  if (sameDay(date, yesterday)) return "Hier";
  return dayFormat.format(date);
};

export const isSameDay = (a, b) => sameDay(new Date(a), new Date(b));

export const unreadLabel = (n) => `${n} message${n > 1 ? "s" : ""} non lu${n > 1 ? "s" : ""}`;
