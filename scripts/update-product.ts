/**
 * Updates a single refrigeration product via the VTSE admin API.
 * Usage: bun run update-product.ts <product-json-file>
 */

import jwt from 'jsonwebtoken';

const API_BASE = 'https://vtse-api.vtse-rjt.workers.dev';
const JWT_SECRET = 'vtse-admin-jwt-secret-2024-vishvakarma';

function getToken(): string {
  return jwt.sign(
    { id: 'admin-1', email: 'admin@vtse.com', name: 'Admin' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function updateProduct(productFile: string) {
  const product = JSON.parse(await Bun.file(productFile).text());
  const content = product.content || {};
  const imageB64 = product.image_b64 || '';

  const updateData: any = {
    id: product.id,
    images: imageB64 ? [imageB64] : [],
    shortDesc: content.shortDesc || product.name,
    fullDesc: content.fullDesc || '',
    techSpecs: content.techSpecs || [],
    keyFeatures: content.keyFeatures || [],
    seoHashtags: content.seoHashtags || [],
  };

  const token = getToken();
  const resp = await fetch(`${API_BASE}/api/admin/products`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(updateData),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`API ${resp.status}: ${text}`);
  }

  return await resp.json();
}

const file = process.argv[2];
if (!file) {
  console.error('Usage: bun run update-product.ts <product-json-file>');
  process.exit(1);
}

updateProduct(file)
  .then(() => console.log(`OK: ${file}`))
  .catch((e) => { console.error(`FAIL: ${file} - ${e.message}`); process.exit(1); });
