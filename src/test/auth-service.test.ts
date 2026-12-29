import { afterEach, describe, expect, it } from "vitest";
import {
  getCurrentUser,
  getSession,
  signInWithEmailMock,
  signInWithGoogleMock,
  signOut,
  signUpWithEmailMock,
  updateUserProfile,
} from "@/services/authService";

const values = new Map<string, string>();
Object.defineProperty(window, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    clear: () => values.clear(),
  },
});

afterEach(() => {
  window.localStorage.clear();
});

describe("local auth service", () => {
  it("signs in the demo account and clears its session on sign out", async () => {
    await expect(signInWithEmailMock("VALENTINA@example.com", "pawfinds123"))
      .resolves.toMatchObject({ uid: "ceja-user-1", status: "ACTIVE" });
    expect(getCurrentUser()?.email).toBe("valentina@example.com");

    signOut();

    expect(getCurrentUser()).toBeNull();
  });

  it("creates a local session for the Google demo action", async () => {
    const user = await signInWithGoogleMock();

    expect(user.email).toBe("google.demo@pawfinds.local");
    expect(getSession()).toEqual({ uid: user.uid });
    expect(getCurrentUser()).toEqual(user);
  });

  it("creates an account, updates its profile, and rejects duplicate or short-password signups", async () => {
    await expect(signUpWithEmailMock("Ada Lovelace", "ada@example.com", "short"))
      .rejects.toThrow("al menos 6");

    const user = await signUpWithEmailMock("Ada Lovelace", "ada@example.com", "pawfinds456");
    expect(updateUserProfile({ displayName: "Ada L.", photoURL: "/demo.jpg" }))
      .toMatchObject({ uid: user.uid, displayName: "Ada L.", photoURL: "/demo.jpg" });
    await expect(signUpWithEmailMock("Otra Ada", "ADA@example.com", "pawfinds789"))
      .rejects.toThrow("Ya existe");
    expect(getCurrentUser()?.displayName).toBe("Ada L.");
  });
});
