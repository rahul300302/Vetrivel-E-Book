type Identity = { slug: string; language: string; category_id?: string | null };
export const cleanTitle = (title: string) => title.replace('Ayyappan Tamil Devotional eBook (copy)', 'Ayyappan Devotional eBook').replace(/\s+\(copy\)$/i,'').replace(/\s*\((Tamil|English)\)$/i, '');

export function bookKey(row: Identity) {
  const { slug, language, category_id } = row;
  const aliases: Record<string,string> = {
    'kuladeiva-vazhipadu-tamil': 'kuladeivam-tamil',
    'nagamman-varalarum-vazhipadum': 'nagamma-shrines-tamil',
  };
  const match = /^(.*)-(tamil|english)$/.exec(aliases[slug] ?? slug);
  return match && match[2] === language.toLowerCase()
    ? JSON.stringify([category_id, match[1]]) : 'single:' + slug;
}

export function groups<T extends Identity>(rows: T[]) {
  const buckets = new Map<string,T[]>();
  for (const row of rows) {
    const key = bookKey(row);
    const bucket = buckets.get(key) ?? [];
    bucket.push(row);
    buckets.set(key, bucket);
  }
  return [...buckets.values()].flatMap(rows =>
    rows.length === 2 && new Set(rows.map(r=>r.language.toLowerCase())).size === 2
      ? [[...rows].sort((a,b)=>b.language.localeCompare(a.language))]
      : rows.map(row=>[row]));
}

export function catalogue<T extends Identity & {title:string}>(rows:T[]) {
  return groups(rows).map(editions=>({...editions[0],title:cleanTitle(editions[0].title),editions}));
}

const aliases = [
  ['விநாயக','vinayagar','ganesh','ganesha','விநாயகர்','விநாயகரின்'],
  ['ஐயப்ப','ஐயப்பன்','ayyappan','iyyappan'],
  ['முருக','முருகன்','murugan'], ['சிவன்','shiva','sivan'],
  ['அம்மன்','amman'], ['பத்திரகாளி','pathirakali','bhadrakali']
];
export function matches(book: import('./supabase').Product, query:string) {
  const normalize = (s:string)=>s.normalize('NFC').toLowerCase().trim();
  const term = normalize(query);
  const terms = aliases.find(list=>list.includes(term)) ?? [term];
  return (book.editions ?? [book]).some(b=>{
    const text = normalize([b.title,b.tamil_title,b.slug,b.category_name,b.description].join(' '));
    return terms.some(t=>text.includes(t));
  });
}
