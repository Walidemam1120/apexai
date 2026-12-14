# Product card images

Two sets, one generator (`image-set/cards/html/` for the full tile, `image-set/cards/app/html/` for the in-app one).

- `full/` - the full tile: index, category, Arabic and English name, clay rule, fabric line, colourway chip, price in π, sizes. Use it where the image stands alone (Pi listing, ads, social). Not served as product images.
- `public/uploads/seed/*.jpg` - the in-app tile: a full-bleed colour field of the first colourway, the index top right, the colourway names and the fabric line printed over the field. No name, no price, no sizes, no category line, because the store card and the product page already print those under the image. Ink is picked per tile from the field's luminance so the type stays above 5:1 contrast.

Filenames match `prisma/seed.mjs`. Prices are the seed retail price divided by 3.40 (PI_RATE_EGP_PER_PI).
