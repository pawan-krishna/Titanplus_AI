export function toISO(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayISO() {
  return toISO(new Date());
}

export function formatTime(value) {
  const date = new Date(value);
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatDate(value) {
  const date = new Date(value);
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function getRelativeDateLabel(iso) {
  const today = todayISO();
  const yesterday = toISO(new Date(Date.now() - 86400000));
  const tomorrow = toISO(new Date(Date.now() + 86400000));

  if (iso === today) return "TODAY";
  if (iso === yesterday) return "YESTERDAY";
  if (iso === tomorrow) return "TOMORROW";
  
  return formatDate(new Date(iso)).toUpperCase();
}
