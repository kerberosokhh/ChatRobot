import { apiFetch, setToken } from "./client";

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserOut {
  id: string;
  email: string;
  nickname: string;
  role: string;
}

export async function register(
  email: string,
  password: string,
  nickname?: string
): Promise<UserOut> {
  const data = await apiFetch<TokenResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, nickname }),
  });
  setToken(data.access_token);
  return getMe();
}

export async function login(email: string, password: string): Promise<UserOut> {
  const data = await apiFetch<TokenResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(data.access_token);
  return getMe();
}

export async function getMe(): Promise<UserOut> {
  return apiFetch<UserOut>("/users/me");
}

export function logout() {
  setToken(null);
}
