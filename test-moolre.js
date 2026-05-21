import fs from 'fs';
import path from 'path';

async function run() {
  const axios = (await import('axios')).default;
  const dotenv = await import('dotenv');
  dotenv.config({ path: path.join(process.cwd(), 'server', '.env') });

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-API-USER': process.env.MOOLRE_API_USER || '',
    'X-API-PUBKEY': process.env.MOOLRE_API_PUBKEY || '',
  };
  if (process.env.MOOLRE_API_VASKEY) headers['X-API-VASKEY'] = process.env.MOOLRE_API_VASKEY;
  if (process.env.MOOLRE_API_KEY) headers['X-API-KEY'] = process.env.MOOLRE_API_KEY;

  const url = process.env.MOOLRE_API_URL || 'https://api.moolre.com';

  console.log('Using headers:', { ...headers, 'X-API-USER': '***', 'X-API-PUBKEY': '***', 'X-API-VASKEY': '***' });

  try {
    console.log('Testing /open/sms/send with type 2...');
    const res = await axios.post(url + '/open/sms/send', { type: 2 }, { headers });
    console.log(JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error('Error on /open/sms/send:', err.response ? err.response.data : err.message);
  }

  try {
    console.log('Testing /open/sms/query with type 2...');
    const res2 = await axios.post(url + '/open/sms/query', { type: 2 }, { headers });
    console.log(JSON.stringify(res2.data, null, 2));
  } catch (err) {
    console.error('Error on /open/sms/query:', err.response ? err.response.data : err.message);
  }
}

run();
