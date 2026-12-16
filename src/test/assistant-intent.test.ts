import { describe, expect, it } from "vitest";

import { nameWords, parseIntent, scoreText } from "@/lib/assistant-intent";

describe("parseIntent", () => {
  it("detects the content type and keeps the topic words", () => {
    const intent = parseIntent("أريد عظات عن الصلاة");
    expect(intent.type).toBe("sermon");
    expect(intent.tokens).toEqual(["الصلاه"]);
  });

  it("understands a glued preposition before a title or a topic", () => {
    expect(parseIntent("أقوال للقمص تادرس").tokens).toEqual(["تادرس"]);
    expect(parseIntent("أقوال للصلاة").tokens).toEqual(["الصلاه"]);
  });

  it("detects a request for recently read items", () => {
    const intent = parseIntent("ما الذي قرأته مؤخراً؟");
    expect(intent.wantsRecent).toBe(true);
    expect(intent.tokens).toEqual([]);
  });

  it("detects a request for suggestions", () => {
    expect(parseIntent("اقترح لي شيئاً").wantsSuggestions).toBe(true);
  });

  it("ignores titles when reading a father's name", () => {
    expect(parseIntent("كتب القمص متى المسكين").tokens).toEqual(["متي", "المسكين"]);
    expect(nameWords("قداسة البابا شنوده الثالث")).toEqual(["شنوده"]);
  });
});

describe("scoreText", () => {
  it("ranks title matches above body matches", () => {
    expect(scoreText(["صلاه"], "الصلاة", "نص")).toBeGreaterThan(
      scoreText(["صلاه"], "عنوان", "الصلاة"),
    );
  });
});
