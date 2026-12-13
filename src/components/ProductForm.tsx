'use client';

import { useActionState } from 'react';
import { saveProduct, type ProductState } from '@/app/actions/seller';
import { deleteProductImage } from '@/app/actions/seller';
import SubmitButton from './SubmitButton';

type Category = { id: string; nameAr: string; nameEn: string };
type Image = { id: string; url: string };

export type ProductFormValues = {
  id?: string;
  titleAr?: string;
  titleEn?: string;
  description?: string;
  categoryId?: string;
  retailPrice?: string;
  wholesalePrice?: string;
  wholesaleMinQty?: number;
  stock?: number;
  sizes?: string[];
  colors?: string[];
  images?: Image[];
};

export default function ProductForm({
  categories,
  values = {},
  labels,
}: {
  categories: Category[];
  values?: ProductFormValues;
  labels: {
    titleAr: string;
    titleEn: string;
    description: string;
    category: string;
    retailPrice: string;
    wholesalePrice: string;
    wholesaleMinQty: string;
    stock: string;
    sizes: string;
    colors: string;
    images: string;
    save: string;
    cancel: string;
    remove: string;
  };
}) {
  const [state, formAction] = useActionState<ProductState, FormData>(saveProduct, {});

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-4">
        {values.id && <input type="hidden" name="id" value={values.id} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="titleAr">
              {labels.titleAr}
            </label>
            <input id="titleAr" name="titleAr" className="input" defaultValue={values.titleAr} required />
          </div>
          <div>
            <label className="label" htmlFor="titleEn">
              {labels.titleEn}
            </label>
            <input id="titleEn" name="titleEn" className="input" defaultValue={values.titleEn} />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="description">
            {labels.description}
          </label>
          <textarea
            id="description"
            name="description"
            className="input min-h-24"
            defaultValue={values.description}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="categoryId">
              {labels.category}
            </label>
            <select id="categoryId" name="categoryId" className="input" defaultValue={values.categoryId} required>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nameAr} / {category.nameEn}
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
              className="input"
              defaultValue={values.stock ?? 0}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="retailPrice">
              {labels.retailPrice}
            </label>
            <input
              id="retailPrice"
              name="retailPrice"
              type="number"
              step="0.01"
              min="0"
              className="input"
              defaultValue={values.retailPrice}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="wholesalePrice">
              {labels.wholesalePrice}
            </label>
            <input
              id="wholesalePrice"
              name="wholesalePrice"
              type="number"
              step="0.01"
              min="0"
              className="input"
              defaultValue={values.wholesalePrice}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="wholesaleMinQty">
              {labels.wholesaleMinQty}
            </label>
            <input
              id="wholesaleMinQty"
              name="wholesaleMinQty"
              type="number"
              min="1"
              className="input"
              defaultValue={values.wholesaleMinQty ?? 3}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="sizes">
              {labels.sizes}
            </label>
            <input
              id="sizes"
              name="sizes"
              className="input"
              defaultValue={(values.sizes ?? ['S', 'M', 'L', 'XL']).join(', ')}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="colors">
              {labels.colors}
            </label>
            <input
              id="colors"
              name="colors"
              className="input"
              defaultValue={(values.colors ?? ['أسود', 'أبيض']).join(', ')}
              required
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="images">
            {labels.images}
          </label>
          <input
            id="images"
            name="images"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            multiple
            className="block w-full cursor-pointer rounded-xl border border-dashed border-ink-300 bg-white px-3 py-3 text-xs text-ink-500"
          />
        </div>

        {state.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{state.error}</p>}

        <div className="flex items-center gap-3">
          <SubmitButton label={labels.save} className="btn-primary" />
          <a href="/seller/products" className="btn-ghost">
            {labels.cancel}
          </a>
        </div>
      </form>

      {values.images && values.images.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {values.images.map((image) => (
            <div key={image.id} className="card overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="" className="aspect-square w-full object-cover" />
              <form action={deleteProductImage} className="border-t border-ink-100 p-1.5 text-center">
                <input type="hidden" name="imageId" value={image.id} />
                <button type="submit" className="text-[11px] font-bold text-rose-600">
                  {labels.remove}
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
