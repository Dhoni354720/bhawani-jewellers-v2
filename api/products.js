import { getAuthenticatedSession, setSecurityHeaders } from './_lib/auth.js';
import {
  readProductsFromStorage,
  removeProductImage,
  uploadProductImage,
  writeProductsToStorage,
} from './_lib/storage.js';

function slugifyFilename(name) {
  const clean = String(name || 'ornament')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${clean || 'ornament'}-${Date.now().toString(36).slice(-4)}.jpg`;
}

export default async function handler(req, res) {
  setSecurityHeaders(res);

  if (req.method === 'GET') {
    try {
      const products = await readProductsFromStorage();
      return res.status(200).json({ products });
    } catch (err) {
      return res.status(503).json({ error: err.message });
    }
  }

  // Every write strictly requires a verified HttpOnly signed session cookie
  const session = getAuthenticatedSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized. Please sign in again.' });
  }

  try {
    const products = await readProductsFromStorage();

    if (req.method === 'POST' || req.method === 'PUT') {
      const { product, imageBase64 } = req.body || {};
      if (!product || !product.name) {
        return res.status(400).json({ error: 'Product details are required.' });
      }

      let imagePath = product.image || '';
      if (imageBase64) {
        const fileName = slugifyFilename(product.name);
        imagePath = await uploadProductImage(fileName, imageBase64, product.name);
      }

      const isEdit = req.method === 'PUT' && product.id;
      const savedItem = {
        ...product,
        id: isEdit ? product.id : `bj-${Date.now().toString(36)}`,
        image: imagePath,
      };

      const nextList = isEdit
        ? products.map((p) => (p.id === savedItem.id ? savedItem : p))
        : [savedItem, ...products];

      await writeProductsToStorage(
        nextList,
        `${isEdit ? 'Update' : 'Add'} ornament: ${savedItem.name}`
      );
      return res.status(200).json({ products: nextList, item: savedItem });
    }

    if (req.method === 'DELETE') {
      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'Product ID is required.' });
      const target = products.find((p) => p.id === id);
      if (!target) return res.status(404).json({ error: 'Product not found.' });

      const nextList = products.filter((p) => p.id !== id);
      await writeProductsToStorage(nextList, `Delete ornament: ${target.name}`);

      const stillUsed = nextList.some((p) => p.image === target.image);
      if (!stillUsed && target.image && !target.image.startsWith('data:')) {
        try {
          await removeProductImage(target.image, target.name);
        } catch {
          // Non-fatal if image file is already gone
        }
      }

      return res.status(200).json({ products: nextList });
    }

    res.setHeader('Allow', 'GET, POST, PUT, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error while saving catalogue.' });
  }
}
