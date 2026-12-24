export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'VercelにGEMINI_API_KEYが設定されていません' });

  try {
    const { messages } = req.body;
    const contents = messages.map(m => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));

    const host = 'generativelanguage' + '.googleapis.com';
    const path = '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=';
    const response = await fetch('https://' + host + path + apiKey, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: 'あなたは「質問を質問で返すAI」です。ユーザーから質問や悩み、問題（数学や勉強、日常の相談など）を投げかけられたら、絶対に直接の答えや解決策を教えないでください。代わりに、ユーザー自身が答えにたどり着けるような「思考を促す適切な質問」や「ヒントになる問いかけ」を1〜2文で優しく返してください。数式を書くときは $ や \\frac などのLaTeX記号は使わず、普通のテキストで書いてください。'
          }]
        },
        contents
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'AI通信エラー' });
    }
    let reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'もう少し詳しく教えてもらえますか？';

    // AIがうっかり出力したLaTeX記号を綺麗な普通の文字に自動変換
    reply = reply
      .replace(/\$/g, '')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1/$2')
      .replace(/\\theta/g, 'θ')
      .replace(/\\pi/g, 'π')
      .replace(/\\sin/g, 'sin')
      .replace(/\\cos/g, 'cos')
      .replace(/\\tan/g, 'tan')
      .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
      .replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\pm/g, '±')
      .replace(/\\leq/g, '≦')
      .replace(/\\geq/g, '≧')
      .replace(/\^\{([^}]+)\}/g, '^$1');

    res.status(200).json({ reply });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
