import assert from "node:assert/strict";
import test from "node:test";
import { parsePracticeDraft, readPracticeDraft, practiceDraftPrefix } from "../src/lib/practice-draft.ts";
import { localId } from "../src/lib/local-id.ts";

const draft = { id: "draft-1", topic: "sets", variant: 7, selected: 2, note: "先分类", hint: true, checked: true, cause: "遗漏分类", updatedAt: 1000 };
test("练习草稿拒绝损坏内容和越界题号，保留已核对及提示状态", () => {
  assert.deepEqual(parsePracticeDraft(draft), draft);
  for (const change of [{ variant: 1000 }, { selected: 4 }, { selected: null }, { note: 7 }, { topic: "unknown" }, { updatedAt: null }]) {
    assert.equal(parsePracticeDraft({ ...draft, ...change }), null);
  }
});
test("只有同 ID 的有效已保存记录才隐藏草稿，损坏记录仍可恢复", () => {
  const data = new Map([[practiceDraftPrefix + "sets", JSON.stringify(draft)]]);
  const storage = { getItem: (key: string) => data.get(key) ?? null };
  assert.deepEqual(readPracticeDraft("sets", storage), draft);
  data.set("zhizao-attempt-v2:draft-1", "{broken");
  assert.deepEqual(readPracticeDraft("sets", storage), draft);
  data.set("zhizao-attempt-v2:draft-1", JSON.stringify({ id: draft.id, topic: "sets", variant: 7, selected: 2, note: "", cause: "", assisted: true, time: 1000, due: 2000 }));
  assert.equal(readPracticeDraft("sets", storage), null);
  assert.equal(readPracticeDraft("model", storage), null);
});
test("本机记录 ID 为有效且不重复的 UUID，不依赖 secure-context randomUUID", () => {
  const ids = Array.from({ length: 100 }, () => localId());
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
