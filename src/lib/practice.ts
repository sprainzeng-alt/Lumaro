export type Topic = "sets" | "cases" | "model";
export const topics: Record<Topic, string> = {
  sets: "集合与参数",
  cases: "分类讨论",
  model: "分段利润建模",
};
export type Exercise = {
  prompt: string;
  choices: string[];
  correct: number;
  hint: string;
  solution: string;
};
export function exercise(topic: Topic, n: number): Exercise {
  const item = makeExercise(topic, n);
  const shift = (n + topic.length) % 4;
  return {
    ...item,
    choices: [...item.choices.slice(shift), ...item.choices.slice(0, shift)],
    correct: (item.correct - shift + 4) % 4,
  };
}
function makeExercise(topic: Topic, n: number): Exercise {
  if (!Number.isInteger(n) || n < 0 || n > 999) throw Error("题号超出范围");
  const a = 2 + n;
  if (topic === "sets") {
    if (n % 2 === 0)
      return {
        prompt: `设 A={x | (x−${a})/(x+1)≤0}，B=[m,m+2]。求 A∩B≠∅ 时 m 的范围。`,
        choices: [`[−3,${a})`, `(−3,${a}]`, `(−1,${a}]`, `[−3,${a}]`],
        correct: 1,
        hint: "先标出分母为零和分子为零的点，再看两个区间在哪两端刚好分离。",
        solution: `符号分析得到 A=(−1,${a}]。B 的右端必须大于 −1，左端必须小于等于 ${a}，即 m+2>−1 且 m≤${a}。注意 m=−3 时只碰到已排除的 −1。`,
      };
    return {
      prompt: `A=[0,${2 * a}]，B={x | m≤x≤${a}−m}。若 B⊆A，求 m 的范围（允许空集）。`,
      choices: [`[0,${a / 2}]`, "[0,+∞)", `(${a / 2},+∞)`, "全体实数"],
      correct: 1,
      hint: "先单列下端大于上端的情形。",
      solution: `m>${a / 2} 时 B 为空集，必为子集。其余情形需 m≥0 且 ${a}−m≤${2 * a}，合并为 0≤m≤${a / 2}。两种情形取并集得 m≥0。`,
    };
  }
  if (topic === "cases" && n % 2 === 1) {
    return {
      prompt: `求含参数方程 (t−${a})x²+2x+t−${a}=0 恰有一个实数解时所有 t 的和。`,
      choices: [String(2 * a), String(3 * a), String(a), "0"],
      correct: 1,
      hint: "二次项系数可能等于零。",
      solution: `t=${a} 时为一次方程，有唯一解。其余情形需判别式为零，即 (t−${a})²=1，得 t=${a - 1} 或 ${a + 1}。三个参数值之和为 ${3 * a}。`,
    };
  }
  if (topic === "cases")
    return {
      prompt: `在区间 [0,${a}] 上，f(x)=x²−2tx 的最小值恰为 −1。t 等于多少？请先写出顶点落在区间外的情况。`,
      choices: ["−1 或 1", "1", String((a * a + 1) / (2 * a)), "−1"],
      correct: 1,
      hint: `顶点横坐标是 t。分别考虑 t<0、0≤t≤${a} 和 t>${a}。`,
      solution: `t<0 时最小值为 f(0)=0。顶点在区间内时最小值为 −t²，故仅 t=1 合条件。t>${a} 时，由 f(${a})=−1 求得 t=(${a}²+1)/(2×${a})，但它小于 ${a}，舍去。`,
    };
  const cap = 20 + 2 * n,
    peak = cap + 4,
    base = 2 * peak,
    fixed = 10;
  if (n % 2 === 1)
    return {
      prompt: `售出x份时每份常规收益为 ${base}−x 元，0≤x≤${cap + 8}，超过${cap}份的部分每份再扣4元配送费。使总利润最大的销量是多少？`,
      choices: [String(cap), String(cap + 2), String(peak), String(cap + 8)],
      correct: 1,
      hint: "第二段的顶点可能仍在第二段内，先列式再比较。",
      solution: `第一段到${cap}份时达到本段最高。第二段为 x(${base}−x)−4(x−${cap})，顶点在${cap + 2}份，比门槛处多赚4元。故应售${cap + 2}份。`,
    };
  return {
    prompt: `义卖每天售出 x 份（0≤x≤${cap + 8}，x为整数）。扣除常规成本后每份收益为 ${base}−x 元。超过 ${cap} 份的部分，每份另付配送费10元，当天另有固定支出10元。售出多少份利润最大？`,
    choices: [String(peak), String(cap + 8), String(cap), String(cap - 1)],
    correct: 2,
    hint: "把超过门槛的配送费写成 10(x−门槛)，再分别检查两段的顶点是否在本段。",
    solution: `第一段 P=x(${base}−x)−${fixed}，顶点在 x=${peak}，故在 [0,${cap}] 递增。第二段再扣 10(x−${cap})，顶点移至 x=${peak - 5}，落在第二段左侧，这一段递减。两式在门槛处相接，最大利润为 ${cap * (base - cap) - fixed} 元，对应 ${cap} 份。`,
  };
}
export type Attempt = {
  id: string;
  topic: Topic;
  variant: number;
  selected: number;
  note: string;
  cause: string;
  assisted: boolean;
  time: number;
  due: number;
};
export function independent(a: Attempt) {
  return !a.assisted && a.selected === exercise(a.topic, a.variant).correct;
}
export function schedule(
  time: number,
  success: boolean,
  previousIndependent: number,
) {
  const days = success ? [1, 3, 7, 14][Math.min(previousIndependent, 3)] : 1;
  return time + days * 86400000;
}
