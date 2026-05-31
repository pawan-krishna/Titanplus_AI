function getDayRange(value) {
  const base = value ? new Date(`${value}T00:00:00`) : new Date();

  if (Number.isNaN(base.getTime())) {
    const error = new Error("Invalid date. Use YYYY-MM-DD.");
    error.statusCode = 400;
    throw error;
  }

  const start = new Date(base);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start, end };
}

function toNumber(value, fallback = 0) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

module.exports = {
  getDayRange,
  toNumber
};

