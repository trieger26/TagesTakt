// =============================================================================
// TagesTakt – Supabase Edge Function: analyze-meal-photo
// Schätzt Kalorien & Makronährstoffe aus einem Essensfoto über die kostenlose
// Google Gemini API (gemini-2.5-flash, Free Tier).
// Deployment:
//   supabase secrets set GEMINI_API_KEY=...
//   supabase functions deploy analyze-meal-photo
// =============================================================================
// @ts-nocheck — Deno Runtime (wird direkt von Supabase Edge Functions ausgeführt)

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const PROMPT = `Du bist ein sachlicher, hilfreicher deutschsprachiger Ernährungsberater.
Analysiere das Foto einer Mahlzeit, eines Snacks oder eines Getränks und schätze realistische Nährwerte für die sichtbare Portion.
Antworte AUSSCHLIESSLICH als gültiges JSON-Objekt mit genau diesen Feldern (keine Markdown-Codeblöcke, kein Zusatztext):
{
  "title": "Kurzer, klarer deutscher Name des Gerichts",
  "estimated_portion": "Geschätzte sichtbare Menge auf Deutsch",
  "calories_kcal": 420,
  "protein_g": 24.5,
  "carbs_g": 45.0,
  "fat_g": 15.0,
  "meal_slot": "breakfast | lunch | dinner | dessert | snack",
  "confidence": "high | medium | low",
  "notes": "Kurzer sachlicher 1-Satz-Hinweis auf Deutsch zu erkannten Zutaten / Unsicherheiten."
}`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const body = await req.json();
    const imageBase64 = String(body.imageBase64 ?? '').trim();
    const mimeType = String(body.mimeType ?? 'image/jpeg').trim() || 'image/jpeg';
    const hint = String(body.hint ?? '').trim();
    const apiKey = String(Deno.env.get('GEMINI_API_KEY') ?? '').trim();

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error:
            'GEMINI_API_KEY ist noch nicht als Supabase Secret hinterlegt (supabase secrets set GEMINI_API_KEY=...).',
        }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    if (!imageBase64) {
      return new Response(JSON.stringify({ error: 'Kein Foto übermittelt.' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const userPrompt = hint ? `${PROMPT}\n\nZusätzlicher Hinweis vom Nutzer: ${hint}` : PROMPT;
    const MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];
    let upstream = null;

    for (const model of MODELS) {
      upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: userPrompt },
                  { inline_data: { mime_type: mimeType, data: imageBase64 } },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        },
      );
      if (upstream.status !== 404) break;
    }

    if (!upstream || !upstream.ok) {
      const status = upstream?.status ?? 502;
      const errText = upstream ? await upstream.text().catch(() => '') : '';
      return new Response(
        JSON.stringify({
          error:
            status === 429
              ? 'Das kostenlose Gemini-Tageslimit wurde kurzzeitig erreicht. Bitte versuche es in ein paar Minuten erneut oder trage die Werte kurz manuell ein.'
              : `Gemini-Analyse fehlgeschlagen (HTTP ${status}): ${errText.slice(0, 220)}`,
        }),
        { status, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    const data = await upstream.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => (typeof p?.text === 'string' ? p.text : ''))
        .join('\n')
        .trim() ?? '';

    return new Response(JSON.stringify({ rawText }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Foto konnte nicht analysiert werden.',
      }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  }
});
