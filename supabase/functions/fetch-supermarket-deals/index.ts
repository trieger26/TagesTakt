// =============================================================================
// TagesTakt – Supabase Edge Function: fetch-supermarket-deals
// Ruft aktuelle deutsche Wochenangebote (KaufDA / DE-Supermärkte) via Apify ab.
// Deployment:
//   supabase secrets set APIFY_API_TOKEN=apify_api_...
//   supabase functions deploy fetch-supermarket-deals
// =============================================================================
// @ts-nocheck — Deno Runtime (wird direkt von Supabase Edge Functions ausgeführt)

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ACTOR_IDS = {
  marktguru: 'trev0n~marktguru-gazetki-scraper',
  kaufda: 'hipersoft~kaufda-scraper',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const body = await req.json();
    const provider = body.provider === 'kaufda' ? 'kaufda' : 'marktguru';
    const token = String(body.apifyToken || Deno.env.get('APIFY_API_TOKEN') || '').trim();

    if (!token) {
      return new Response(
        JSON.stringify({
          error:
            'Kein Apify API-Token konfiguriert. Hinterlege APIFY_API_TOKEN als Supabase Secret oder direkt im Einrichtungsfeld.',
        }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    const actorId = ACTOR_IDS[provider];
    const actorInput = body.actorInput ?? {};

    const url = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&timeout=50&memory=512`;
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(actorInput),
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return new Response(
        JSON.stringify({
          error: `Apify-Abruf fehlgeschlagen (HTTP ${upstream.status}): ${errText.slice(0, 220)}`,
        }),
        { status: upstream.status, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    const rawItems = await upstream.json();
    return new Response(
      JSON.stringify({
        provider,
        actorId,
        rawItems: Array.isArray(rawItems) ? rawItems : [],
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Unbekannter Fehler beim Angebots-Abruf.',
      }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  }
});
