import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { action, topic, answer } = req.body;

  try {
    if (action === "generate_topic") {
      const message = await client.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 256,
        messages: [
          {
            role: "user",
            content: `大喜利のお題を1つ生成してください。ユーモアがあり、日本語で短く（50文字以内）、誰でも答えやすいお題にしてください。お題だけを返してください。例：「もし地球が丸くなかったら、どんな困ったことが起きる？」`,
          },
        ],
      });
      return res.status(200).json({ topic: message.content[0].text.trim() });
    }

    if (action === "evaluate_answer") {
      if (!topic || !answer) {
        return res.status(400).json({ error: "topic and answer are required" });
      }

      const message = await client.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 512,
        messages: [
          {
            role: "user",
            content: `大喜利の採点をしてください。

お題：${topic}
回答：${answer}

以下のJSON形式のみで返してください（他の文字は一切含めないこと）：
{"score": 数字, "comment": "コメント文"}

scoreは0〜100の整数で面白さを評価してください。
commentは採点理由や面白ポイントを30〜60文字の日本語で書いてください。ユーモアを交えて。`,
          },
        ],
      });

      const raw = message.content[0].text.trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("Invalid response format");
      const result = JSON.parse(jsonMatch[0]);

      return res.status(200).json({
        score: Math.min(100, Math.max(0, Math.round(result.score))),
        comment: result.comment,
      });
    }

    if (action === "sample_answer") {
      if (!topic) {
        return res.status(400).json({ error: "topic is required" });
      }

      const message = await client.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 256,
        messages: [
          {
            role: "user",
            content: `大喜利のお題に対して、笑えるお手本の回答を1つ考えてください。

お題：${topic}

回答だけを返してください（説明や前置きは不要）。`,
          },
        ],
      });
      return res.status(200).json({ sample: message.content[0].text.trim() });
    }

    return res.status(400).json({ error: "Invalid action" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
