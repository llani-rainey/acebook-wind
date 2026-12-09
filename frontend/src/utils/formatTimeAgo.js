const relativeTimeFormatter = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

export function formatTimeAgo(date, now = Date.now()) {
  const timestamp = new Date(date).getTime();

  // Handle missing or invalid dates
  if (!Number.isFinite(timestamp)) {
    return null;
  }

  // Negative means the post was created in the past
  const differenceInSeconds = Math.round(
    (timestamp - now) / 1000
  );

  const absoluteDifference = Math.abs(differenceInSeconds);

  if (absoluteDifference < 10) {
    return "just now";
  }

  if (absoluteDifference < 60) {
    return relativeTimeFormatter.format(
      differenceInSeconds,
      "second"
    );
  }

  if (absoluteDifference < 3600) {
    return relativeTimeFormatter.format(
      Math.round(differenceInSeconds / 60),
      "minute"
    );
  }

  if (absoluteDifference < 86400) {
    return relativeTimeFormatter.format(
      Math.round(differenceInSeconds / 3600),
      "hour"
    );
  }

  if (absoluteDifference < 604800) {
    return relativeTimeFormatter.format(
      Math.round(differenceInSeconds / 86400),
      "day"
    );
  }

  if (absoluteDifference < 2629800) {
    return relativeTimeFormatter.format(
      Math.round(differenceInSeconds / 604800),
      "week"
    );
  }

  if (absoluteDifference < 31557600) {
    return relativeTimeFormatter.format(
      Math.round(differenceInSeconds / 2629800),
      "month"
    );
  }

  return relativeTimeFormatter.format(
    Math.round(differenceInSeconds / 31557600),
    "year"
  );
}