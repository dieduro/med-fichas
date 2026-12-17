import type {BrowserContext, Page} from "@playwright/test";

import {expect} from "@playwright/test";

export const userId = "63ec1aa8-07fe-4c01-8f3b-7e6da32b5a16";

export const user = {
  id: userId,
  aud: "authenticated",
  app_metadata: {},
  user_metadata: {},
  email: "patient-test@example.test",
  created_at: "2026-01-01",
};

export const patient = {
  id: "6413203a-ab73-43dc-b92a-466c2282c99f",
  full_name: "Paciente remoto",
  email: "",
  phone_number: "",
  gender: "other",
  dob: null as string | null,
  notes: "Historia inicial",
  health_insurance: "",
  user_id: "system",
};

export type Account = typeof user;

export type StoredPatient = typeof patient & Record<string, unknown>;

export function sessionCookie(account: Account) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = [
    Buffer.from(JSON.stringify({alg: "HS256", typ: "JWT"})).toString("base64url"),
    Buffer.from(JSON.stringify({sub: account.id, exp})).toString("base64url"),
    "test-signature",
  ].join(".");
  const session = {
    access_token: token,
    refresh_token: "test-refresh-token",
    expires_in: 3600,
    expires_at: exp,
    token_type: "bearer",
    user: account,
  };

  return {
    name: "sb-patients-auth-token",
    value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
    domain: "localhost",
    path: "/",
  };
}

// Serves the Supabase auth and patients endpoints the app calls, from the test's own records.
export async function mockSupabase(
  context: BrowserContext,
  {
    account = () => user,
    list,
    save,
  }: {
    account?: () => Account;
    list: (url: URL) => unknown[];
    save?: (data: StoredPatient) => void;
  },
) {
  await context.route("https://patients.example.test/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (url.pathname === "/auth/v1/user") return route.fulfill({json: account()});
    if (url.pathname === "/auth/v1/logout") return route.fulfill({status: 204});
    if (request.method() === "POST" && save) {
      const data: StoredPatient = request.postDataJSON();

      save(data);

      return route.fulfill({json: {id: data.id}});
    }

    return route.fulfill({json: url.searchParams.has("id") ? [] : list(url)});
  });
}

// Installs the service worker as a signed-out visitor, then signs in and reloads.
export async function signIn(page: Page, context: BrowserContext, account: Account = user) {
  await page.goto("/");
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), {timeout: 15000})
    .toBe(true);
  await context.addCookies([sessionCookie(account)]);
  await page.reload();
}
