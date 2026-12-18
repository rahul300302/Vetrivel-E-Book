'use server';

import { revalidateTag } from 'next/cache';
import { requireAdmin } from '@/lib/supabase/admin';
import { PUBLIC_CATALOGUE_TAG } from '@/lib/public-catalogue';

const publicEntities = new Set(['product', 'category', 'settings', 'offers', 'banners', 'reviews', 'comments']);

export async function recordAdminChange(action: string, entity: string, entityId: string | null = null) {
  const { supabase, user } = await requireAdmin();
  if (publicEntities.has(entity)) revalidateTag(PUBLIC_CATALOGUE_TAG);
  const { error } = await supabase.from('activity_logs').insert({
    actor_id: user.id,
    action: action.slice(0, 80),
    entity: entity.slice(0, 80),
    entity_id: entityId?.slice(0, 256) ?? null,
  });
  if (error) console.error('Could not record admin activity:', error.code);
}