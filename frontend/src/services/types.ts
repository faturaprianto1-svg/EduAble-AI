export type Data = Record<string, any>;

export type User = {
  id: number | string;
  role: string;
  class_id: number | null;
  full_name: string;
  email: string;
  username?: string;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
