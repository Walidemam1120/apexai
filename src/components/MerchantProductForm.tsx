'use client';

import { useActionState, useState } from 'react';
import { saveMerchantProduct, type MerchantState } from '@/app/actions/merchant';
import SubmitButton from './SubmitButton';

type Category = { id: string; nameAr: string; nameEn: string };

export type MerchantProductValues = {
  id?: string;
  name?: string;
  description?: string;
  categoryId?: string;
  pricePi?: string;
  stock?: number;
  imageUrl?: string | null;
};

const MAX_EDGE = 1400;
const MAX_UPLOAD_BYTES = 900 * 1024;

/**
 * Phone cameras produce 4-8 MB photos. The browser shrinks one to a 1400px
 * JPEG before it is sent, so the upload stays small on a mobile connection and
 * the server action never hits its body limit.
 */
async function shrinkImage(file: File): Promise<File> {
  if (file.size <= MAX_UPLOAD_BYTES && !file.type.includes('heic')) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob) return file;
    return new File([blob], 'product.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

export default function MerchantProductForm({
  categories,
  values = {},
  labels,
}: {
  categories: Category[];
  values?: MerchantProductValues;
  labels: {
    name: string;
    namePlaceholder: string;
    description: string;
    descriptionPlaceholder: string;
    category: string;
    categoryPlaceholder: string;
    pricePi: string;
    priceHint: string;
    stock: string;
    image: string;
    imageHint: string;
    save: string;
    cancel: string;
    currentImage: string;
  };
}) {
  const [state, formAction] = useActionState<MerchantState, FormData>(saveMerchantProduct, {});
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');

  async function handleImage(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const original = input.files?.[0];
    if (!original) {
      setPreview(null);
      setFileName('');
      return;
    }
    const shrunk = await shrinkImage(original);
    if (shrunk !== original) {
      try {
        const transfer = new DataTransfer();
        transfer.items.add(shrunk);
        input.files = transfer.files;
      } catch {
        // The original file is still a valid upload if the browser refuses the swap.
      }
    }
    setFileName(shrunk.name);
    setPreview(URL.createObjectURL(shrunk));
  }

  return (
    <form action={formAction} className="space-y-4">
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <div>
        <label className="label" htmlFor="name">
          {labels.name}
        </label>
        <input
          id="name"
          name="name"
          className="input"
          defaultValue={values.name}
          placeholder={labels.namePlaceholder}
          maxLength={80}
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="description">
          {labels.description}
        </label>
        <textarea
          id="description"
          name="description"
          className="input min-h-28"
          defaultValue={values.description}
          placeholder={labels.descriptionPlaceholder}
          maxLength={800}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="categoryId">
            {labels.category}
          </label>
          <select id="categoryId" name="categoryId" className="input" defaultValue={values.categoryId ?? ''} required>
            <option value="" disabled>
              {labels.categoryPlaceholder}
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.nameAr}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="stock">
            {labels.stock}
          </label>
          <input
            id="stock"
            name="stock"
            type="number"
            min="0"
            max="100000"
            step="1"
            className="input"
            defaultValue={values.stock ?? 1}
            required
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="pricePi">
          {labels.pricePi}
        </label>
        <div className="flex items-center gap-2">
          <input
            id="pricePi"
            name="pricePi"
            type="number"
            min="1"
            max="100000"
            step="1"
            className="input"
            defaultValue={values.pricePi}
            required
          />
          <span className="shrink-0 text-lg font-black text-ink-700">π</span>
        </div>
        <p className="mt-1 text-[11px] text-ink-400">{labels.priceHint}</p>
      </div>

      <div>
        <label className="label" htmlFor="image">
          {labels.image}
        </label>
        {values.imageUrl && !preview && (
          <div className="mb-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={values.imageUrl} alt="" className="h-16 w-16 rounded-lg object-cover" />
            <span className="text-[11px] text-ink-400">{labels.currentImage}</span>
          </div>
        )}
        {preview && (
          <div className="mb-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="h-16 w-16 rounded-lg object-cover" />
            <span className="truncate text-[11px] text-ink-400">{fileName}</span>
          </div>
        )}
        <input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="block w-full cursor-pointer rounded-xl border border-dashed border-ink-300 bg-white px-3 py-3 text-xs text-ink-500"
          onChange={handleImage}
          required={!values.id && !values.imageUrl}
        />
        <p className="mt-1 text-[11px] text-ink-400">{labels.imageHint}</p>
      </div>

      {state.error && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{state.error}</p>
      )}

      <div className="flex items-center gap-3">
        <SubmitButton label={labels.save} className="btn-primary" />
        <a href="/merchant" className="btn-ghost">
          {labels.cancel}
        </a>
      </div>
    </form>
  );
}
