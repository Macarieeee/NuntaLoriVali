const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Missing public Supabase configuration');
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const response = await fetch(`${url}/rest/v1/site_health?id=eq.1&select=status`, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    const rows = await response.json();
    if (rows.length !== 1 || rows[0].status !== 'ok') throw new Error('Invalid database health response');
    console.log('PASS: Supabase database is available. Guest data was not accessed.');
    break;
  } catch (error) {
    console.error(`Attempt ${attempt}: ${error.message}`);
    if (attempt === 3) process.exit(1);
    await new Promise(resolve => setTimeout(resolve, 10000));
  }
}
