export type ApiSuccess<T> = {
  data: T;
};

export type ApiValidationError = {
  message: string;
  errors: Record<string, string[]>;
};
