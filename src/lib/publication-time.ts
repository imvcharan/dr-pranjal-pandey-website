const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string) {
  const cached = formatterCache.get(timeZone);
  if (cached) {
    return cached;
  }
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  formatter.format(new Date(0));
  formatterCache.set(timeZone, formatter);
  return formatter;
}

function partsToDateTime(parts: Intl.DateTimeFormatPart[]) {
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

export function localDateTimeToUtc(value: string, timeZone: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    throw new Error("Choose a valid publication date and time.");
  }
  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const desired = {
    year: Number(yearText),
    month: Number(monthText),
    day: Number(dayText),
    hour: Number(hourText),
    minute: Number(minuteText),
  };
  const desiredEpoch = Date.UTC(
    desired.year,
    desired.month - 1,
    desired.day,
    desired.hour,
    desired.minute,
  );
  const checkDate = new Date(desiredEpoch);
  if (
    checkDate.getUTCFullYear() !== desired.year ||
    checkDate.getUTCMonth() + 1 !== desired.month ||
    checkDate.getUTCDate() !== desired.day ||
    desired.hour > 23 ||
    desired.minute > 59
  ) {
    throw new Error("Choose a valid publication date and time.");
  }

  const formatter = getFormatter(timeZone);
  let timestamp = desiredEpoch;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const actual = partsToDateTime(formatter.formatToParts(new Date(timestamp)));
    const actualEpoch = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
    );
    const difference = desiredEpoch - actualEpoch;
    timestamp += difference;
    if (difference === 0) {
      break;
    }
  }

  const verified = partsToDateTime(formatter.formatToParts(new Date(timestamp)));
  if (
    verified.year !== desired.year ||
    verified.month !== desired.month ||
    verified.day !== desired.day ||
    verified.hour !== desired.hour ||
    verified.minute !== desired.minute
  ) {
    throw new Error("That local time does not exist in the selected timezone.");
  }
  return new Date(timestamp).toISOString().slice(0, 19).replace("T", " ");
}

export function utcToLocalDateTime(value: string, timeZone: string) {
  const timestamp = new Date(value.endsWith("Z") ? value : `${value.replace(" ", "T")}Z`);
  if (Number.isNaN(timestamp.valueOf())) {
    throw new Error("Stored publication time is invalid.");
  }
  const local = partsToDateTime(getFormatter(timeZone).formatToParts(timestamp));
  return `${String(local.year).padStart(4, "0")}-${String(local.month).padStart(2, "0")}-${String(local.day).padStart(2, "0")}T${String(local.hour).padStart(2, "0")}:${String(local.minute).padStart(2, "0")}`;
}
