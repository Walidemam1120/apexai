# Product card images

Two sets, one generator (`image-set/cards/html/`).

- `full/` - the full tile: index, category, Arabic and English name, clay rule, fabric line, colourway chip, price in π, sizes. Use it where the image stands alone (Pi listing, ads, social). Not served as product images.
- `public/uploads/seed/*.jpg` - the in-app tile: the same tile minus the English name, the price and the sizes, because the store card and the product page already print those under the image.

Filenames match `prisma/seed.mjs`. Prices are the seed retail price divided by 3.40 (PI_RATE_EGP_PER_PI).
