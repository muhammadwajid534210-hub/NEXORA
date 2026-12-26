export default {
  async fetch(req, env) {
    const cors = {'Access-Control-Allow-Origin': 'https://muhammadwajid534210-hub.github.io',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST'};
    if (req.method === 'OPTIONS') return new Response(null, {headers: cors});
    const fail = (msg, status) => new Response(msg, {status, headers: cors});
    if (req.method !== 'POST' || !env.APP_KEY || req.headers.get('Authorization') !== 'Bearer ' + env.APP_KEY) return fail('Not allowed', 401);
    try {
      const {prompt} = await req.json();
      const out = await env.AI.run('@cf/black-forest-labs/flux-1-schnell', {prompt: String(prompt).slice(0, 1500), steps: 4});
      return Response.json({image: out.image}, {headers: cors});
    } catch (e) { return fail(e.message, 500); }
  }
};
