import { describe, expect, it } from "vitest";

import { applySetCookies } from "./set-cookie";

describe("applySetCookies", () => {
  it("adds, replaces and removes cookies", () => {
    const result = applySetCookies("a=1; session_data=old; theme=dark", [
      "session_data=new; Path=/; HttpOnly; Max-Age=300",
      "b=2; Path=/",
      "theme=; Path=/; Max-Age=0",
    ]);
    expect(result).toBe("a=1; session_data=new; b=2");
  });

  it("keeps values that contain an equals sign", () => {
    expect(applySetCookies("", ["token=abc.def==; Path=/"])).toBe("token=abc.def==");
  });
});
