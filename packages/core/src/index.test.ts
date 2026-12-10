import { describe, expect, test } from "bun:test";
import { fullName } from "./index";

describe("fullName", () => {
  test("joins first and last name", () => {
    expect(fullName({ first_name: "Ada", last_name: "Lovelace" })).toBe("Ada Lovelace");
  });

  test("trims when a part is empty", () => {
    expect(fullName({ first_name: "Cher", last_name: "" })).toBe("Cher");
  });
});
