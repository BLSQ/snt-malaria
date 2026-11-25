import { ApiError } from 'Iaso/libs/Api';

export const BUDGET_UNAVAILABLE_STATUS = 409;

export const getBudgetErrorMessage = (error: unknown): string | undefined =>
    error instanceof ApiError && error.status === BUDGET_UNAVAILABLE_STATUS
        ? error.details?.detail
        : undefined;
