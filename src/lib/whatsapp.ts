export function whatsapp(number:string, title:string, language:'Tamil'|'English', link:string,
  name:string, phone:string, order?:{price:string; reference:string; tracking:string}) {
  const message = [
    'Hello Vetrivel-EBook!', '',
    order ? 'I would like to order this eBook.' : 'Could you confirm availability and price for this language?',
    '', 'Book Name: '+title, 'Language: '+(language==='Tamil'?'Tamil (தமிழ்)':language),
    ...(order ? ['Price: '+order.price] : []),
    'Format: PDF', 'Book Link: '+link, '', 'Name: '+name, 'WhatsApp: '+phone,
    ...(order ? ['Order reference: '+order.reference,'Digital order details and ebook download: '+order.tracking,
      '', 'Please share the payment details.'] : []),
    '', 'Thank you!'
  ].join('\n');
  return 'https://wa.me/'+number+'?text='+encodeURIComponent(message);
}
