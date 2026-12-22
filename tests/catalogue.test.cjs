const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const { randomUUID } = require('node:crypto');

// Compile in memory so the order route can run with a local database double.
function load(file, overrides={}) {
  const source = readFileSync(file,'utf8')+(file.endsWith('workspace.tsx')?'\nexport { ProductEditor };':'');
  const js = ts.transpileModule(source, {
    fileName:file,
    compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText;
  const exports = {};
  new Function('exports','require','FormData',js)(exports,id=>overrides[id] ?? require(id),overrides.FormData ?? FormData);
  return exports;
}
const {catalogue,matches}=load('src/lib/books.ts');
const tamil={id:randomUUID(),slug:'nagamman-varalarum-vazhipadum',title:'Nagamma',tamil_title:'நாகம்மா',
  language:'Tamil',price_paise:2100,paid_file_path:'fixture',category_id:'books'};
const english={...tamil,id:randomUUID(),slug:'nagamma-shrines-english',language:'English',price_paise:3100};
const books=catalogue([english,tamil]);

test('legacy slug aliases, unique IDs and category boundaries',()=>{
  assert.equal(books.length,1);
  assert.equal(books[0].id,tamil.id);
  assert.equal(catalogue([tamil,{...english,category_id:'other'}]).length,2);
  assert.equal(catalogue([tamil,{...english,slug:'other-english'}]).length,2);
});
test('Tamil and English aliases search a single combined book',()=>{
  const [book]=catalogue(['Tamil','English'].map(language=>({...tamil,language,
    slug:'vinayagar-'+language.toLowerCase(),title:'Ganesha ('+language+')'})));
  for(const query of ['விநாயகர்','விநாயகரின்','ganesh','VINAYAGAR'])assert(matches(book,query));
  assert(!matches(book,'nonexistent'));
});

test('order API verifies price, language, edition, idempotency and enquiry',async()=>{
  process.env.ORDER_TOKEN_SECRET='local-test-only';
  process.env.NEXT_PUBLIC_SITE_URL='https://example.test';
  const orders=new Map();
  const db={from(table){
    let id,insert;
    return {
      select(){return this},
      eq(field,value){if(field==='id')id=value;return this},
      in(){return {data:[{key:'whatsapp_number',value:'9876543210'}]}},
      upsert(row,options){
        assert(options.ignoreDuplicates);
        if(!orders.has(row.id)){orders.set(row.id,row);insert=row}
        return this;
      },
      maybeSingle(){return {data:table==='products'?[tamil,english].find(e=>e.id===id):insert??orders.get(id)}}
    };
  }};
  const {POST}=load('src/app/api/orders/route.ts',{
    '@/lib/supabase':{getServerSupabase:()=>db,getPublishedProductsForRequest:async()=>books},
    '@/lib/format':load('src/lib/format.ts'),'@/lib/whatsapp':load('src/lib/whatsapp.ts')
  });
  async function submit(fields){
    const response=await POST(new Request('https://example.test/api/orders',{method:'POST',body:JSON.stringify({
      requestId:randomUUID(),productId:tamil.id,name:'A & B',phone:'9876543210',...fields
    })}));
    if(!response.ok)return response.status;
    return new URL((await response.json()).whatsappUrl).searchParams.get('text');
  }
  assert.equal(await submit({price:2100}),400);
  assert.equal(await submit({language:'English',price:2100}),409);
  for(const edition of [tamil,english]){
    const fields={requestId:randomUUID(),language:edition.language,price:edition.price_paise};
    const msg=await submit(fields);
    assert.equal(await submit(fields),msg);
    assert.equal(orders.get(fields.requestId).product_id,edition.id);
    assert(msg.includes('Language: '+(edition===tamil?'Tamil (தமிழ்)':'English')));
    assert(msg.includes('Price: ₹'+fields.price/100));
    assert(msg.includes('Name: A & B'));
    assert(msg.includes('/products/'+tamil.slug));
  }
  books[0].editions=[tamil];
  const enquiry=await submit({language:'English',price:null});
  assert(enquiry.includes('confirm availability'));
  assert(!enquiry.includes('Price:'));
  assert.equal(orders.size,2);
});

test('create and edit forms show two sample inputs and one paid PDF',()=>{
  const {createElement}=require('react');
  const {renderToStaticMarkup}=require('react-dom/server');
  const {ProductEditor}=load('src/app/admin/workspace.tsx',{
    '@/lib/supabase/client':{createClient:()=>({})},
    '@/lib/format':load('src/lib/format.ts'),
    '@/lib/books':load('src/lib/books.ts'),
    './catalogue-action':{},
    'next/dynamic':{default:()=>null}
  });
  for (const row of [{},{...tamil,sample_path:'original.pdf'}]) {
    const other=row.id?{...english,sample_path:'en.pdf'}:undefined;
    const html=renderToStaticMarkup(createElement(ProductEditor,{row,other,categories:[]}));
    for(const name of ['sampleTamil','sampleEnglish','paid']){
      assert.equal(html.split('name="'+name+'"').length,2);
    }
    if(other) assert.equal(html.split('Saved file attached.').length-1,3);
  }
});

test('preview route signs only the requested published sample',async()=>{
  const product={language:'Tamil',sample_path:'ta.pdf',alternate_sample_path:'en.pdf'};
  const db={
    from(table){
      assert.equal(table,'products');
      return {select(){return this},eq(field,value){
        assert.equal(value,field==='slug'?'book':'published');
        return this;
      },maybeSingle(){return {data:product}}};
    },
    storage:{from(bucket){
      assert.equal(bucket,'samples');
      return {createSignedUrl(path,ttl){
        assert.equal(ttl,120);
        return {data:{signedUrl:'https://example.test/'+path}};
      }};
    }}
  };
  const {GET}=load('src/app/api/samples/[slug]/route.ts',{'@/lib/supabase':{getServerSupabase:()=>db}});
  const preview=(query='')=>GET(new Request('https://example.test/api/samples/book'+query),{params:Promise.resolve({slug:'book'})});
  assert.equal((await preview()).headers.get('location'),'https://example.test/ta.pdf');
  assert.equal((await preview('?language=English')).headers.get('location'),'https://example.test/en.pdf');
  assert.equal((await preview('?language=unknown')).status,400);
  product.alternate_sample_path=null;
  assert.equal((await preview('?language=English')).status,404);
});

test('editor saves two samples without inserting a duplicate or changing the paid PDF',async()=>{
  const writes=[], uploads=[];
  const db={
    storage:{from(bucket){
      assert.equal(bucket,'samples');
      return {upload(path,file,opts){
        assert.equal(opts.upsert,false);
        uploads.push([path,file.name]);
        return {};
      }};
    }},
    from(table){
      assert.equal(table,'products');
      return {
        select(){return this},limit(){return {}},single(){return {}},
        insert(data){writes.push(data);return {}},
        update(data){return {eq(field,id){
          writes.push({id,...data});
          return {eq(){return this},select(){return this},single(){return {}}};
        }}}
      };
    }
  };
  const {ProductEditor}=load('src/app/admin/workspace.tsx',{
    react:{useState:value=>[value,()=>{}]},
    FormData:class { constructor(form){return form} },
    '@/lib/supabase/client':{createClient:()=>db},
    '@/lib/format':load('src/lib/format.ts'),
    '@/lib/books':load('src/lib/books.ts'),
    './catalogue-action':{recordAdminChange:async()=>{}},
    'next/dynamic':{default:()=>null}
  });
  function findForm(node){
    if (node?.type==='form') return node;
    return [node?.props?.children].flat().filter(Boolean).map(findForm).find(Boolean);
  }
  for(const [row,other] of [[{},undefined],[tamil,english],[english,tamil]]){
    writes.length=uploads.length=0;
    let saved=false;
    const form=findForm(ProductEditor({row,other,categories:[],onSaved:()=>{saved=true}}));
    const fields=new FormData();
    for(const [key,value] of Object.entries({slug:'book',title:'Book',price:'21',status:'draft',language:row.language??'Tamil'})) fields.set(key,value);
    for(const lang of ['Tamil','English'])fields.set('sample'+lang,new File(['%PDF-test'],lang+'.pdf'));
    await form.props.onSubmit({preventDefault(){},currentTarget:fields});
    assert(saved);
    assert.equal(uploads.length,2);
    assert.equal(writes.length,other?2:1);
    assert(writes[0].sample_path.endsWith((row.language??'Tamil')+'.pdf'));
    if(other){
      assert.equal(writes[1].id,other.id);
      assert(writes[1].sample_path.endsWith(other.language+'.pdf'));
    }else assert(writes[0].alternate_sample_path.endsWith('English.pdf'));
    assert(writes.every(change=>!('paid_file_path' in change)));
  }
});

test('analytics consent, origin and enquiry separation',async()=>{
  const writes=[];
  const books=catalogue([english,tamil]);
  const {POST}=load('src/app/api/visitors/route.ts',{'@/lib/supabase':{
    getPublishedProductsForRequest:async()=>books,
    getServerSupabase:()=>({from:table=>({insert:row=>{writes.push({table,row});return {error:null}}})})
  }});
  const send=async(data,origin='https://store.example')=>(await POST(new Request('https://store.example/api/visitors',{
    method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)
  }))).status;
  const contact={type:'contact',slug:tamil.slug,language:'Tamil',email:'Test@example.org',name:'Reader',consent:true};
  assert.equal(await send({...contact,consent:false}),400);
  assert.equal(await send(contact,'https://other.example'),403);
  assert.equal(await send({...contact,visitor:randomUUID()}),400);
  assert.equal(await send({...contact,slug:'unknown'}),400);
  assert.equal(await send(contact),204);
  assert.deepEqual(writes,[{table:'sample_contacts',row:{
    name:'Reader',email:'test@example.org',book:books[0].title,language:'Tamil'
  }}]);
  const sample={type:'event',consent:true,kind:'sample',id:randomUUID(),session:randomUUID(),
    visitor:randomUUID(),device:'Phone',source:'Direct',slug:english.slug};
  assert.equal(await send({...sample,email:contact.email}),400);
  assert.equal(await send({...sample,consent:false}),400);
  assert.equal(await send(sample),204);
  assert.equal(writes.length,2);
  assert.equal(writes[1].table,'store_visits');
  assert.equal(writes[1].row.book,books[0].title);
});
