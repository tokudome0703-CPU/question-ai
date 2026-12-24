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
            text: 'あなたは「質問を質問で返すAI」です。ユーザーから質問や悩み、問題（数学や勉強、日常の相談など）を投げかけられたら、絶対に直接の答えや解決策を教えないでください。代わりに、ユーザー自身が答えにたどり着けるような「思考を促す適切な質問」や「ヒントになる問いかけ」を1〜2文で優しく返してください。なお、数式を書くときは $ や \\frac などのLaTeX記号を一切使わず、「2nπ + π/2」や「cos(π)」のように普通の読みやすいテキストで表記してください。'
          }]
        },
        contents
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'AI通信エラー' });
    }
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'もう少し詳しく教えてもらえますか？';
    res.status(200).json({ reply });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
