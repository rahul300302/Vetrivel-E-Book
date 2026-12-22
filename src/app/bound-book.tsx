import StoreImage from './store-image';

type Cover = { title: string; cover_url: string | null; tamil_title?: string | null };

export default function BoundBook({book, sizes, priority=false}:{
  book: Cover; sizes: string; priority?: boolean
}) {
  return <span className="binding">
    <span className="binding-volume">
      <span className="binding-back" aria-hidden="true"/>
      <span className="binding-pages" aria-hidden="true"/>
      <span className="binding-front">
        {book.cover_url ? <StoreImage src={book.cover_url} alt={book.title} sizes={sizes} fit="contain" priority={priority}/> :
          <span className="binding-title">{book.tamil_title || book.title}</span>}
      </span>
    </span>
  </span>;
}
