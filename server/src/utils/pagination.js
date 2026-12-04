const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

export const getPagination = (query = {}) => {
  const pageValue = Number(query.page);
  const limitValue = Number(query.limit);

  const page =
    Number.isInteger(pageValue) && pageValue > 0
      ? pageValue
      : DEFAULT_PAGE;

  const limit =
    Number.isInteger(limitValue) && limitValue > 0
      ? Math.min(limitValue, MAX_LIMIT)
      : DEFAULT_LIMIT;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const getPaginationMetadata = ({
  page,
  limit,
  total,
}) => {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPreviousPage: page > 1,
  };
};
