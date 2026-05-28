import { $ } from "bun";
import { expect, test, describe } from "bun:test";
import { decode } from "../src/pap";

describe("psql tool", () => {
  test("psql tool > help payload structure", async () => {
    const { stdout } = await $`bun psql/psql.ts -h`.quiet();
    const blocks = decode(stdout.toString().trim());
    expect(blocks.length).toBe(5);
    const helpMap = blocks[4];
    expect(helpMap.usage).toEqual(blocks[3]);
  });
});
