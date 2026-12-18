import type { Metadata } from 'next';
import SavedBooks from './saved-books';
import { getPublishedProducts } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Saved books' };
export default async function WishlistPage() { return <SavedBooks products={await getPublishedProducts()}/>; }
