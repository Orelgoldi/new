// Serverless: add/update a lead in Smoove and subscribe to the webinar list.
// SMOOVE_API_KEY is set in Vercel env (never in the browser).
const SMOOVE_LIST_ID = 1158574; // "צדק אחזקות - עמוד נחיתה שלב שקט"
const DEFAULT_UTM_CAMPAIGN = 'a.t_tzedek_holdings_2540';
const UTM_FIELD_IDS = { utm_campaign: 'i5', utm_medium: 'i6', utm_source: 'i7', utm_content: 'i14' };
const QUALIFIED_STATUS_FIELD_ID = 'i20';
function splitName(f){const p=String(f||'').trim().split(/\s+/);const firstName=p.shift()||'';return{firstName,lastName:p.join(' ')};}
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }
  const apiKey = process.env.SMOOVE_API_KEY;
  if (!apiKey) { res.status(500).json({ error: 'Server is missing SMOOVE_API_KEY' }); return; }
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const { name, phone, email, qualified, utm_source, utm_medium, utm_campaign, utm_content } = body || {};
  if (!name || !phone || !email) { res.status(400).json({ error: 'Missing name, phone or email' }); return; }
  const { firstName, lastName } = splitName(name);
  const customFields = {};
  const utms = { utm_source, utm_medium, utm_content, utm_campaign: utm_campaign || DEFAULT_UTM_CAMPAIGN };
  for (const [k, v] of Object.entries(utms)) { if (v) customFields[UTM_FIELD_IDS[k]] = v; }
  if (qualified === 'כן' || qualified === 'לא') customFields[QUALIFIED_STATUS_FIELD_ID] = qualified;
  try {
    const r = await fetch('https://rest.smoove.io/v1/Contacts?updateIfExists=true&restoreIfDeleted=true&restoreIfUnsubscribed=true', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ email, cellPhone: phone, firstName, lastName, lists_ToSubscribe: [SMOOVE_LIST_ID], customFields }),
    });
    const text = await r.text();
    if (!r.ok) { res.status(502).json({ error: 'Smoove error', details: text }); return; }
    res.status(200).json({ ok: true });
  } catch (err) { res.status(500).json({ error: 'Unexpected error', details: String(err) }); }
};
