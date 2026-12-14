/**
 * The shop's real stock, one entry per garment, in the order the shop shows them.
 *
 * Built from the fifteen photos the owner sent on 14 Dec 2026. Two rules decided
 * the copy:
 *
 * 1. No brand name anywhere. Some of the garments carry another company's name
 *    printed on them and the owner has not confirmed they are authentic, so the
 *    listings describe the design, the colourway and the cut instead. The photos
 *    themselves still show what is printed on the garment; that is his call.
 * 2. Prices are written once, in Pi, as pricePi below - that is the number a
 *    customer pays and the only number to change. The app stores prices in EGP
 *    and converts them with PI_RATE_EGP_PER_PI, so the import multiplies by that
 *    same rate and the storefront lands back on exactly this number. Anything he
 *    has not priced stays null: the storefront then says "price to be set" and
 *    refuses to sell it, rather than showing a number he never agreed to.
 *
 * For this build the deployment's rate is 162.66 EGP per Pi (his instruction:
 * price as if 1 Pi = $3, the all-time high, at USD/EGP 54.22). That makes a
 * 750 EGP hoodie 5 Pi and an 1100 EGP tracksuit 7 Pi. When real selling starts
 * he changes the rate to the market one and rewrites pricePi to the number he
 * wants to charge; nothing else in the code needs to move.
 *
 * Stock counts are placeholders too, sized so the shop does not read as sold out.
 * Everything in this file is editable: change a line, run the import again, and
 * the product is updated in place instead of duplicated.
 */

/**
 * EGP per Pi used to derive the stored price from pricePi. Reads the
 * deployment's own PI_RATE_EGP_PER_PI so the number the shop shows and the
 * number the import stores can never drift apart; 162.66 is only the fallback
 * for a machine with no environment.
 */
const DEFAULT_EGP_PER_PI = 162.66;

export function egpPerPi() {
  const raw = Number((process.env.PI_RATE_EGP_PER_PI ?? '').trim());
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_EGP_PER_PI;
}

/** The EGP value the app stores for a price written in Pi. */
export function egpForPi(pi) {
  return Math.round(pi * egpPerPi() * 100) / 100;
}

export const catalogueCategories = {
  hoodies: { nameAr: 'هوديز وسويتشيرتات', nameEn: 'Hoodies' },
  tracksuits: { nameAr: 'أطقم رياضية', nameEn: 'Tracksuits' },
};

export const catalogue = [
  {
    key: 'race-hoodie-white',
    // THE PRICE, in Pi - the one number to edit. null = not priced yet.
    pricePi: 5,
    category: 'hoodies',
    titleAr: 'هودي سباق أبيض بحواف حمراء وطبعة 07',
    titleEn: 'White racing hoodie with red piping and 07 print',
    descriptionAr:
      'هودي بسحّاب كامل وقلنسوة مبطنة، أبيض بحواف حمراء على الكتفين والقلنسوة والجيب، وطبعة كبيرة برقم 07 على الصدر والظهر. جيب كنغر، سحّاب معدني، أساور وحاشية مضلعة، وقماش ميلتون ثقيل بقصة واسعة.',
    descriptionEn:
      'Full-zip hoodie with a lined hood, white with red piping along the shoulders, hood and pocket, and a large 07 number print on the chest and back. Kangaroo pocket, metal zip, ribbed cuffs and hem, heavy melton in a relaxed cut.',
    colourAr: 'أبيض',
    colourEn: 'White',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 12,
    images: [
      '/uploads/catalogue/hoodie-race-white-front.jpg',
      '/uploads/catalogue/hoodie-race-white-full.jpg',
      '/uploads/catalogue/hoodie-race-white-back.jpg',
      '/uploads/catalogue/hoodie-race-white-back-detail.jpg',
    ],
  },
  {
    key: 'race-hoodie-black',
    // THE PRICE, in Pi - the one number to edit. null = not priced yet.
    pricePi: 5,
    category: 'hoodies',
    titleAr: 'هودي سباق أسود بحواف حمراء وطبعة 07',
    titleEn: 'Black racing hoodie with red piping and 07 print',
    descriptionAr:
      'نفس القصة بالأسود: هودي بسحّاب كامل وقلنسوة مبطنة، بحواف حمراء على الكتفين والقلنسوة والجيب، وطبعة بيضاء برقم 07 على الصدر والظهر. جيب كنغر، سحّاب معدني، أساور مضلعة، وقماش ميلتون ثقيل بقصة واسعة.',
    descriptionEn:
      'The same cut in black: full-zip hoodie with a lined hood, red piping along the shoulders, hood and pocket, and a white 07 print on the chest and back. Kangaroo pocket, metal zip, ribbed cuffs, heavy melton in a relaxed cut.',
    colourAr: 'أسود',
    colourEn: 'Black',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 12,
    images: [
      '/uploads/catalogue/hoodie-race-black-front.jpg',
      '/uploads/catalogue/hoodie-race-black-hanging.jpg',
      '/uploads/catalogue/hoodie-race-black-back.jpg',
      '/uploads/catalogue/hoodie-race-pair-back.jpg',
    ],
  },
  {
    key: 'print-hoodie-black',
    // THE PRICE, in Pi - the one number to edit. null = not priced yet.
    pricePi: 5,
    category: 'hoodies',
    titleAr: 'هودي أسود بطبعة بيضاء عريضة وخطوط',
    titleEn: 'Black hoodie with a wide white chest print and stripes',
    descriptionAr:
      'هودي أسود بطبعة بيضاء عريضة على الصدر، وفوقها وتحتها تلات خطوط بيضاء. قماش ميلتون ثقيل بقصة مستقيمة وحاشية مضلعة.',
    descriptionEn:
      'Black hoodie with a wide white chest print and three white stripes above and below it. Heavy melton in a straight cut with a ribbed hem.',
    colourAr: 'أسود',
    colourEn: 'Black',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 10,
    images: ['/uploads/catalogue/hoodie-print-black.jpg'],
  },
  {
    key: 'track-bottom-black',
    // THE PRICE, in Pi - the one number to edit. null = not priced yet.
    pricePi: null,
    category: 'tracksuits',
    titleAr: 'قطعة سفلية رياضية سوداء بحزام مطبوع',
    titleEn: 'Black track bottom with a printed waistband',
    descriptionAr:
      'قطعة سفلية رياضية سوداء بحزام مطاطي مطبوع عليه شريط أبيض متكرر، وقماش قطن ناعم بقصة مستقيمة.',
    descriptionEn:
      'Black track bottom with an elastic waistband carrying a repeated white woven tape, in a soft cotton blend with a straight leg.',
    colourAr: 'أسود',
    colourEn: 'Black',
    sizes: ['S', 'M', 'L', 'XL'],
    wholesaleMinQty: 6,
    stock: 14,
    images: ['/uploads/catalogue/track-bottom-black-waistband.jpg'],
  },
  {
    key: 'tracksuit-grey',
    // THE PRICE, in Pi - the one number to edit. null = not priced yet.
    pricePi: 7,
    category: 'tracksuits',
    titleAr: 'طقم رياضي رمادي ميلانج بسحّاب',
    titleEn: 'Grey marl zip tracksuit',
    descriptionAr:
      'طقم من قطعتين بلون رمادي ميلانج: هودي بسحّاب كامل وقلنسوة، وبنطلون رياضي بحزام مطاطي ورباط أبيض. فيه شعار دائري (كوكب) مطرّز على الصدر والرجل، وطبعة سكريبت نازلة على رجل البنطلون. قماش ميلتون ناعم من جوه.',
    descriptionEn:
      'Two-piece set in grey marl: a full-zip hoodie with a lined hood, and joggers with an elastic waistband and a white drawcord. A round planet patch is embroidered on the chest and the leg, with a script print down the leg. Soft brushed melton inside.',
    colourAr: 'رمادي ميلانج',
    colourEn: 'Grey marl',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 3,
    stock: 8,
    images: [
      '/uploads/catalogue/tracksuit-grey-full.jpg',
      '/uploads/catalogue/tracksuit-grey-hoodie.jpg',
      '/uploads/catalogue/tracksuit-pair-front.jpg',
    ],
  },
  {
    key: 'tracksuit-black',
    // THE PRICE, in Pi - the one number to edit. null = not priced yet.
    pricePi: 7,
    category: 'tracksuits',
    titleAr: 'طقم رياضي أسود بسحّاب',
    titleEn: 'Black zip tracksuit',
    descriptionAr:
      'نفس الطقم بالأسود: هودي بسحّاب كامل وقلنسوة، وبنطلون رياضي بحزام مطاطي ورباط أبيض. شعار دائري مطرّز على الصدر والرجل، وطبعة سكريبت بيضاء نازلة على رجل البنطلون.',
    descriptionEn:
      'The same set in black: a full-zip hoodie with a lined hood, and joggers with an elastic waistband and a white drawcord. Embroidered planet patch on the chest and the leg, and a white script print down the leg.',
    colourAr: 'أسود',
    colourEn: 'Black',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 3,
    stock: 8,
    images: [
      '/uploads/catalogue/tracksuit-black-joggers.jpg',
      '/uploads/catalogue/tracksuit-pair-angle.jpg',
    ],
  },
];

/** English description for a catalogue photo, keyed by its file name. */
export const catalogueDescriptionsByImage = Object.fromEntries(
  catalogue.map((item) => [item.images[0].split('/').pop(), item.descriptionEn]),
);

/**
 * Writes the catalogue into an existing database without touching anything the
 * shop already earned: no user, order or session is deleted.
 *
 * - the demo rows are hidden, never deleted, because orders point at them;
 * - the products belong to the shop's own admin account, which gets an approved
 *   seller profile so the storefront prints "apexai" as the seller;
 * - re-running updates the products it created last time instead of duplicating.
 */
export async function importCatalogue(prisma) {
  const slugs = [...new Set(catalogue.map((item) => item.category))];
  const categories = {};
  for (const slug of slugs) {
    const definition = catalogueCategories[slug];
    categories[slug] = await prisma.category.upsert({
      where: { slug },
      update: { nameAr: definition.nameAr, nameEn: definition.nameEn },
      create: { slug, nameAr: definition.nameAr, nameEn: definition.nameEn },
    });
  }

  const seller = await prisma.user.findFirst({ where: { role: 'admin' }, orderBy: { createdAt: 'asc' } });
  if (!seller) throw new Error('no admin account to own the catalogue');
  await prisma.sellerProfile.upsert({
    where: { userId: seller.id },
    update: {},
    create: { userId: seller.id, storeName: 'apexai', status: 'approved' },
  });

  const hidden = await prisma.product.updateMany({
    where: { status: 'active', images: { some: { url: { startsWith: '/uploads/seed/' } } } },
    data: { status: 'hidden' },
  });

  let created = 0;
  let updated = 0;
  for (const [index, item] of catalogue.entries()) {
    const data = {
      categoryId: categories[item.category].id,
      titleAr: item.titleAr,
      titleEn: item.titleEn,
      description: item.descriptionAr,
      retailPrice: item.pricePi == null ? 0 : egpForPi(item.pricePi),
      wholesalePrice: 0,
      wholesaleMinQty: item.wholesaleMinQty,
      stock: item.stock,
      status: 'active',
    };
    const existing = await prisma.product.findFirst({
      where: { sellerId: seller.id, titleEn: item.titleEn },
    });
    const product = existing
      ? await prisma.product.update({ where: { id: existing.id }, data })
      : await prisma.product.create({
          data: { ...data, sellerId: seller.id, createdAt: new Date(Date.now() - index * 60_000) },
        });
    if (existing) updated += 1;
    else created += 1;

    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productVariant.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.createMany({
      data: item.images.map((url, position) => ({ productId: product.id, url, position })),
    });
    await prisma.productVariant.createMany({
      data: item.sizes.map((size, position) => ({
        productId: product.id,
        size,
        color: item.colourAr,
        position,
      })),
    });
  }

  const active = await prisma.product.count({ where: { status: 'active' } });
  return {
    seller: seller.email,
    hidden: hidden.count,
    created,
    updated,
    activeProducts: active,
  };
}
