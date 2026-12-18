'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

export default function CategoryImageUploader({ currentUrl }: { currentUrl?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(currentUrl || '');
  const [error, setError] = useState('');
  const [removeExisting, setRemoveExisting] = useState(false);
  useEffect(() => { setPreview(currentUrl || ''); setRemoveExisting(false); }, [currentUrl]);
  useEffect(() => () => { if (preview.startsWith('blob:')) URL.revokeObjectURL(preview); }, [preview]);
  function choose(file?: File) {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) { setError('Use a JPG, PNG or WebP image.'); return; }
    if (file.size > MAX_BYTES) { setError('Choose an image smaller than 5 MB.'); return; }
    setError(''); setRemoveExisting(false);
    setPreview(URL.createObjectURL(file));
  }
  return <div className="category-image-uploader" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); const file = event.dataTransfer.files[0]; choose(file); if (file && inputRef.current) { const data = new DataTransfer(); data.items.add(file); inputRef.current.files = data.files; } }}>
    <div className="category-upload-preview">{preview && !removeExisting ? <img src={preview} alt="Category profile preview" onError={() => { setPreview(''); setError('The current image could not be loaded. Upload a new image or paste a direct image URL.'); }}/> : <ImagePlus size={27}/>}
    </div>
    <div className="category-upload-actions"><b>Category profile image</b><small>Square image recommended · 800 × 800 · up to 5 MB</small><label className="category-upload-button"><Upload size={15}/>{preview && !removeExisting ? 'Replace image' : 'Choose or drop an image'}<input ref={inputRef} name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => choose(event.currentTarget.files?.[0])}/></label>{(preview || currentUrl) && <button className="category-image-remove" type="button" onClick={() => { setPreview(''); setRemoveExisting(true); if (inputRef.current) inputRef.current.value = ''; }}><Trash2 size={14}/> Remove image</button>}<input type="checkbox" name="remove_image" checked={removeExisting} onChange={event => setRemoveExisting(event.target.checked)} hidden/></div>
    {error && <span className="category-upload-error" role="alert">{error}</span>}
  </div>;
}

export async function createCategoryThumbnail(file: File): Promise<File> {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 480 / Math.max(image.width, image.height));
    if (scale === 1 && file.size <= 150_000) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const thumbnail = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.84));
    if (thumbnail?.type !== 'image/webp' || scale === 1 && thumbnail.size >= file.size) return file;
    return new File([thumbnail], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: thumbnail.type });
  } finally {
    image.close();
  }
}