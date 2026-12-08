/**
 * Parse optional page/limit query params with safe upper bounds so
 * list endpoints cannot dump unbounded collections into memory.
 */
export const parsePagination = (query = {}, defaultLimit = 200, maxLimit = 500) => {
  const parsedLimit = Number.parseInt(query.limit, 10);
  const parsedPage = Number.parseInt(query.page, 10);

  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
    ? Math.min(parsedLimit, maxLimit)
    : defaultLimit;

  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};
