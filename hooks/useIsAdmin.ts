import useAuthStore from "@/stores/useAuthStore";

/**
 * Reads the role name from the access token, the same value the API checks. The role id is a
 * random UUID that differs between databases, so it cannot be compared with a constant.
 */
function isAdminToken(token?: string): boolean {
  try {
    const payload = token?.split(".")[1] ?? "";
    const { role } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return String(role).toLowerCase() === "admin";
  } catch {
    return false;
  }
}

/** Whether the signed-in user is a platform admin. Only decides what to show; the API decides access. */
export const useIsAdmin = () => useAuthStore((state) => isAdminToken(state.accessToken));
