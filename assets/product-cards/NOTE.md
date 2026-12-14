# Product card images

Two sets, one generator (`image-set/cards/html/` for the full tile, `image-set/cards/app/html/` for the in-app one).

- `full/` - the full tile: index, category, Arabic and English name, clay rule, fabric line, colourway chip, price in π, sizes. Use it where the image stands alone (Pi listing, ads, social). Not served as product images.
- `public/uploads/seed/*.jpg` - the in-app tile: a full-bleed colour field of the first colourway, the index top right, and the colourway names at the bottom in Arabic with a Latin line under them. No name, no price, no sizes, no category, no fabric line: the store card and the product page print those, in the reader's own language. The bilingual colour line is what keeps the same image correct on the Arabic and the English side of the store. Ink is picked per tile from the field's luminance so the type stays above 5:1 contrast.

Filenames match `prisma/seed.mjs`. Prices are the seed retail price divided by 3.40 (PI_RATE_EGP_PER_PI).
