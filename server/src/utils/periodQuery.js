import { ApiError } from "./ApiError.js";

export function parsePeriodQuery(query = {}) {
  const now = new Date();
  let month = now.getUTCMonth() + 1;
  let year = now.getUTCFullYear();

  if (query.month !== undefined && query.month !== "") {
    const parsedMonth = Number(query.month);
    if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
      throw new ApiError(400, "Invalid month parameter. Expected an integer between 1 and 12.");
    }
    month = parsedMonth;
  }

  if (query.year !== undefined && query.year !== "") {
    const parsedYear = Number(query.year);
    if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
      throw new ApiError(400, "Invalid year parameter. Expected an integer between 2000 and 2100.");
    }
    year = parsedYear;
  }

  return { month, year };
}
