import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

export const getCatalog = createServerFn({ method: 'GET' }).handler(async () => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'];
  if (!key || !url) throw new Error('تعذر الاتصال بالسوق');
  const db = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
  const [settings, categories, zones, shops, products] = await Promise.all([
    db.from('settings').select('*').eq('id', 1).single(),
    db.from('categories').select('*').order('sort_order').limit(100),
    db.from('zones').select('*').order('sort_order').limit(200),
    db.from('shops').select('id,name,description,category_id,zone_id,address,phone,whatsapp,logo_url,cover_url,hours,delivery_available,pickup_available,status,featured,rating_avg,rating_count,created_at').eq('status','approved').order('featured', {ascending:false}).order('created_at',{ascending:false}).limit(500),
    db.from('products').select('*').eq('hidden',false).order('created_at',{ascending:false}).limit(1000),
  ]);
  for (const result of [settings,categories,zones,shops,products]) if (result.error) throw new Error(result.error.message);
  return { settings: settings.data, categories: categories.data ?? [], zones: zones.data ?? [], shops: shops.data ?? [], products: products.data ?? [] };
});
