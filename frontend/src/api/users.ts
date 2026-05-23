import { apiFetch } from "./client";
import type { UserOut } from "./auth";

export async function updateProfile(body: { nickname: string }): Promise<UserOut> {
  return apiFetch<UserOut>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}
