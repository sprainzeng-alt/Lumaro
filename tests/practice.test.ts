import assert from "node:assert/strict";
import test from "node:test";
import { exercise, schedule } from "../src/lib/practice.ts";

test("三类题的所有变式均有四个不同选项，每次参数轮换仍指向正确答案", () => {
  for (let n = 0; n <= 999; n++) {
    const a = 2 + n,
      cap = 20 + 2 * n;
    for (const topic of ["sets", "cases", "model"] as const) {
      const q = exercise(topic, n);
      assert.equal(new Set(q.choices).size, 4);
      let answer: string;
      if (topic === "model") {
        const profit = (x: number) =>
          x * (2 * (cap + 4) - x) -
          (n % 2 ? 4 : 10) * Math.max(0, x - cap) -
          (n % 2 ? 0 : 10);
        let best = 0;
        for (let x = 1; x <= cap + 8; x++)
          if (profit(x) > profit(best)) best = x;
        answer = String(best);
      } else if (topic === "sets") answer = n % 2 ? "[0,+∞)" : "(−3," + a + "]";
      else answer = n % 2 ? String(3 * a) : "1";
      assert.equal(q.choices[q.correct], answer);
    }
  }
});
test("独立答对逐步延长复习间隔，提示或答错后回到一天", () => {
  for (const [streak, days] of [1, 3, 7, 14, 14].entries()) {
    assert.equal(schedule(0, true, streak), days * 86400000);
    assert.equal(schedule(0, false, streak), 86400000);
  }
});
