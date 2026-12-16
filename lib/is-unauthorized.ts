export function isUnauthorized(response: Response): boolean {
  return response.status === 401;
}
