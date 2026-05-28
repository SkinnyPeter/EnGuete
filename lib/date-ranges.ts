export const APP_TIME_ZONE = "Europe/Berlin";

const dateKeyPattern = /^\d{4}-\d{2}-\d{2}$/;

export function isDateKey(value: string) {
  return dateKeyPattern.test(value) && formatDateKey(parseDateKey(value)) === value;
}

export function getTodayDateKey(timeZone = APP_TIME_ZONE) {
  return formatDateKeyInTimeZone(new Date(), timeZone);
}

export function parseDateKeyInput(value: string | string[] | undefined, fallback = getTodayDateKey()) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return rawValue && isDateKey(rawValue) ? rawValue : fallback;
}

export function addDaysToDateKey(dateKey: string, dayCount: number) {
  const { day, month, year } = parseDateKeyParts(dateKey);
  const date = new Date(Date.UTC(year, month - 1, day + dayCount, 12));

  return formatDateKey(date);
}

export function getDateWindow(endDateKey: string, dayCount: number) {
  const normalizedDayCount = Math.max(Math.floor(dayCount), 1);
  const dates: string[] = [];

  for (let index = normalizedDayCount - 1; index >= 0; index -= 1) {
    dates.push(addDaysToDateKey(endDateKey, -index));
  }

  return dates;
}

export function getZonedDayRange(dateKey: string, timeZone = APP_TIME_ZONE) {
  const start = zonedWallTimeToUtc(dateKey, timeZone);
  const end = zonedWallTimeToUtc(addDaysToDateKey(dateKey, 1), timeZone);

  return { end, start };
}

export function getZonedDateRange(
  startDateKey: string,
  endDateKey: string,
  timeZone = APP_TIME_ZONE,
) {
  return {
    end: zonedWallTimeToUtc(addDaysToDateKey(endDateKey, 1), timeZone),
    start: zonedWallTimeToUtc(startDateKey, timeZone),
  };
}

export function formatDateKeyInTimeZone(date: Date, timeZone = APP_TIME_ZONE) {
  const parts = getTimeZoneDateParts(date, timeZone);

  return [
    String(parts.year).padStart(4, "0"),
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0"),
  ].join("-");
}

export function formatDateLabel(dateKey: string, timeZone = APP_TIME_ZONE) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone,
  }).format(parseDateKey(dateKey));
}

export function formatShortWeekday(dateKey: string, timeZone = APP_TIME_ZONE) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    timeZone,
    weekday: "short",
  }).format(parseDateKey(dateKey));
}

export function isTodayDateKey(dateKey: string, timeZone = APP_TIME_ZONE) {
  return dateKey === getTodayDateKey(timeZone);
}

function zonedWallTimeToUtc(dateKey: string, timeZone: string) {
  const { day, month, year } = parseDateKeyParts(dateKey);
  const wallTimeAsUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  let utcTime = wallTimeAsUtc - getTimeZoneOffsetMs(new Date(wallTimeAsUtc), timeZone);
  utcTime = wallTimeAsUtc - getTimeZoneOffsetMs(new Date(utcTime), timeZone);

  return new Date(utcTime);
}

function getTimeZoneOffsetMs(date: Date, timeZone: string) {
  const parts = getTimeZoneDateParts(date, timeZone);
  const dateAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );

  return dateAsUtc - date.getTime();
}

function getTimeZoneDateParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en", {
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    second: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );

  return {
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    month: values.month,
    second: values.second,
    year: values.year,
  };
}

function parseDateKey(dateKey: string) {
  const { day, month, year } = parseDateKeyParts(dateKey);

  return new Date(Date.UTC(year, month - 1, day, 12));
}

function parseDateKeyParts(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);

  return { day, month, year };
}

function formatDateKey(date: Date) {
  return [
    String(date.getUTCFullYear()).padStart(4, "0"),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}
