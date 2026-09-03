// Diagnose a rejected service role key without ever printing key material.
//
//   SUPABASE_SERVICE_ROLE_KEY='<key>' npm run check:key
//
// Reports the key's shape and claims, then makes one real request. Only the decoded
// `role` / `ref` / `exp` claims are shown — never the key, never the signature.
import { requireSupabase } from './load-env.mjs';

const { url, key } = requireSupabase();
const projectRef = new URL(url).hostname.split('.')[0];

console.log(`project url ref : ${projectRef}`);
console.log(`key length      : ${key.length}`);
console.log(`key shape       : ${key.slice(0, 3)}… (first 3 chars only)`);

const looksJwt = key.startsWith('eyJ');
const looksNewSecret = key.startsWith('sb_secret_');
const looksPublishable = key.startsWith('sb_publishable_');

if (looksPublishable) {
  console.error('\n✗ That is a PUBLISHABLE key. It cannot write and cannot bypass RLS.');
  console.error('  You need the secret / service_role key.');
  process.exit(1);
}

if (looksJwt) {
  try {
    const payload = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString());
    console.log(`format          : legacy JWT`);
    console.log(`  role          : ${payload.role ?? '(none)'}`);
    console.log(`  ref           : ${payload.ref ?? '(none)'}`);
    if (payload.exp) {
      const exp = new Date(payload.exp * 1000);
      console.log(`  expires       : ${exp.toISOString()} ${exp < new Date() ? '*** EXPIRED ***' : '(valid)'}`);
    }
    if (payload.role !== 'service_role') {
      console.error(`\n✗ role is "${payload.role}", not "service_role".`);
      console.error('  An anon key cannot bypass RLS, so the seed cannot write.');
    }
    if (payload.ref && payload.ref !== projectRef) {
      console.error(`\n✗ This key belongs to project "${payload.ref}" but the URL points at "${projectRef}".`);
      console.error('  Wrong project — check which dashboard you copied from.');
    }
  } catch {
    console.error('\n✗ Starts with eyJ but the payload will not decode — key is truncated or mangled.');
    console.error('  A common cause is copying only part of it, or shell quoting eating characters.');
  }
} else if (looksNewSecret) {
  console.log('format          : new-style secret key (sb_secret_…)');
} else {
  console.error('\n✗ Unrecognised key format.');
  console.error('  Expected a legacy JWT (eyJ…) or a new secret key (sb_secret_…).');
  console.error('  If the value looks right, check for a stray newline or smart quotes.');
}

// One real request against a table that exists.
console.log('\nmaking a live request…');
const res = await fetch(`${url}/rest/v1/way_trips?select=id&limit=1`, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
});
console.log(`  status: ${res.status} ${res.statusText}`);
const body = await res.text();
console.log(`  body  : ${body.slice(0, 200)}`);

if (res.ok) {
  console.log('\n✓ Key works. Re-run: npm run seed');
} else if (res.status === 401) {
  console.error('\n✗ 401 — Supabase does not recognise this key at all.');
  console.error('  If your project has legacy JWT keys DISABLED, the old service_role');
  console.error('  JWT stops working and you need the new secret key instead:');
  console.error('  Dashboard > Project Settings > API Keys > Secret keys');
}
