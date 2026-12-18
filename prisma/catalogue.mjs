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
 * 2. Prices are stored in EGP: priceEgp below is the retail number to edit.
 *    wholesalePriceEgp is the editable wholesale number; when an item does not
 *    set one, the import derives a DEMO wholesale price at
 *    DEMO_WHOLESALE_DISCOUNT off retail so the wholesale section can be reviewed.
 *    That derived value is a proposal for the owner to approve or replace, not
 *    an approved selling price, and checkout stays held until he approves
 *    prices and explicitly opens it. pricePi is not stored - it is the demo
 *    reading the import checks against at the fallback rate.
 *
 * The fallback rate is 162.66 EGP per Pi (demo display only: as if 1 Pi = $3
 * at USD/EGP 54.22), so 750 EGP reads as 5 Pi and 1,100 EGP as 7 Pi. It is NOT
 * an approved Mainnet selling rate. Before real selling, the owner sets
 * PI_RATE_EGP_PER_PI to his approved rate and reviews every priceEgp and
 * wholesalePriceEgp; the import reports what each price reads as.

 *
 * Stock counts are placeholders too, sized so the shop does not read as sold out.
 * Everything in this file is editable: change a line, run the import again, and
 * the product is updated in place instead of duplicated.
 */

/**
 * The rate this deployment converts EGP with, read from its own
 * PI_RATE_EGP_PER_PI. Only used to report what a stored price reads as; 162.66
 * is the fallback for a machine with no environment.
 */
const DEFAULT_EGP_PER_PI = 162.66;

/** Demo-only wholesale proposal: 20% off retail until the owner approves prices. */
export const DEMO_WHOLESALE_DISCOUNT = 0.2;

export function wholesalePriceEgpFor(item) {
  if (item.priceEgp == null) return 0;
  if (Number.isFinite(item.wholesalePriceEgp) && item.wholesalePriceEgp > 0) {
    return item.wholesalePriceEgp;
  }
  return Math.round(Number(item.priceEgp) * (1 - DEMO_WHOLESALE_DISCOUNT) * 100) / 100;
}

export function egpPerPi() {
  const raw = Number((process.env.PI_RATE_EGP_PER_PI ?? '').trim());
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_EGP_PER_PI;
}

export const catalogueCategories = {
  hoodies: { nameAr: 'هوديز وتيشيرتات', nameEn: 'Hoodies and tees' },
  tracksuits: { nameAr: 'أطقم رياضية', nameEn: 'Tracksuits' },
  jackets: { nameAr: 'جواكت', nameEn: 'Jackets' },
  caps: { nameAr: 'كابات', nameEn: 'Caps' },
};

export const catalogue = [
  {
    key: 'race-hoodie-white',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 750,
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
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 750,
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
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 750,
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
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 650.64,
    pricePi: 4,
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
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 1100,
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
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 1100,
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
  {
    key: 'leather-jacket-brown',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 975.96,
    pricePi: 6,
    category: 'jackets',
    titleAr: 'جاكيت جلد بني بياقة واقفة',
    titleEn: 'Brown leather jacket with stand collar',
    descriptionAr:
      'جاكيت جلد بلون بني غامق بقصة مستقيمة، بياقة واقفة وسحّاب كامل، جيبين أماميين بسحّاب وجيوب جانبية، وحواف مضلعة عند الأساور والحاشية. بطانة خفيفة ولمسة نهائية مطفية.',
    descriptionEn:
      'Straight-cut leather jacket in dark brown with a stand collar and a full zip, two zip chest pockets and side pockets, ribbed cuffs and hem, light lining and a matte finish.',
    colourAr: 'بني',
    colourEn: 'Brown',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 8,
    images: [
      '/uploads/catalogue/jacket-leather-brown.jpg',
    ],
  },
  {
    key: 'knit-halfzip-grey',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 650.64,
    pricePi: 4,
    category: 'hoodies',
    titleAr: 'بلوفر تريكو رمادي فاتح بنصف سحّاب',
    titleEn: 'Light grey half-zip knit sweater',
    descriptionAr:
      'بلوفر تريكو ناعم بلون رمادي فاتح، بياقة عالية ونصف سحّاب معدني، وحواف مضلعة عند الأساور والحاشية. قصة مستقيمة واسعة شوية، بيتلبس لوحده أو فوق تيشيرت.',
    descriptionEn:
      'Soft light grey knit sweater with a high collar and a metal half zip, ribbed cuffs and hem, in a relaxed straight cut that works on its own or over a tee.',
    colourAr: 'رمادي فاتح',
    colourEn: 'Light grey',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 12,
    images: [
      '/uploads/catalogue/knit-halfzip-grey.jpg',
    ],
  },
  {
    key: 'knit-halfzip-black',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 650.64,
    pricePi: 4,
    category: 'hoodies',
    titleAr: 'بلوفر تريكو أسود بنصف سحّاب',
    titleEn: 'Black half-zip knit sweater',
    descriptionAr:
      'بلوفر تريكو أسود بنفس القصة: ياقة عالية، نصف سحّاب معدني، وحواف مضلعة عند الأساور والحاشية. قماش تريكو ثقيل شوية بملمس ناعم.',
    descriptionEn:
      'Black knit sweater in the same cut: high collar, metal half zip and ribbed cuffs and hem, in a slightly heavier knit with a soft hand.',
    colourAr: 'أسود',
    colourEn: 'Black',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 12,
    images: [
      '/uploads/catalogue/knit-halfzip-black.jpg',
    ],
  },
  {
    key: 'shirt-jacket-black',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 975.96,
    pricePi: 6,
    category: 'jackets',
    titleAr: 'قميص جاكيت أسود بجيبين أماميين',
    titleEn: 'Black shirt-jacket with two chest pockets',
    descriptionAr:
      'قميص جاكيت أسود بأزرار، بياقة كلاسيكية وجيبين أماميين بغطاء، وأكمام طويلة بحواف. قماش سميك شوية، وبيتلبس مقفول أو مفتوح فوق تيشيرت.',
    descriptionEn:
      'Button-through black shirt-jacket with a classic collar, two flapped chest pockets and long cuffed sleeves. Slightly heavy fabric, worn buttoned or open over a tee.',
    colourAr: 'أسود',
    colourEn: 'Black',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 10,
    images: [
      '/uploads/catalogue/shacket-black.jpg',
    ],
  },
  {
    key: 'tracksuit-blue-piped',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 1138.62,
    pricePi: 7,
    category: 'tracksuits',
    titleAr: 'طقم رياضي أزرق بحواف بيضاء',
    titleEn: 'Blue tracksuit with white piping',
    descriptionAr:
      'طقم رياضي من قطعتين بلون أزرق: هودي بسحّاب كامل وقلنسوة، وبنطلون رياضي بحزام مطاطي ورباط. خطوط بيضاء على الكتفين والجيب وعلى جوانب البنطلون، وحواف مضلعة عند الأساور والكعب.',
    descriptionEn:
      'Two-piece tracksuit in blue: full-zip hoodie with a lined hood, and joggers with an elastic drawstring waist. White piping along the shoulders, pocket and leg sides, with ribbed cuffs and hems.',
    colourAr: 'أزرق',
    colourEn: 'Blue',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 10,
    images: [
      '/uploads/catalogue/tracksuit-blue-pair.jpg',
    ],
  },
  {
    key: 'tracksuit-tan-striped',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 1138.62,
    pricePi: 7,
    category: 'tracksuits',
    titleAr: 'طقم رياضي بني فاتح بخطوط بيضاء عريضة',
    titleEn: 'Tan tracksuit with wide white stripes',
    descriptionAr:
      'طقم رياضي بلون بني فاتح: هودي بسحّاب كامل وقلنسوة، وبنطلون بحزام مطاطي ورباط. خطوط بيضاء عريضة على الأكمام وجوانب البنطلون، وطبعة خطية صغيرة على الصدر والبنطلون.',
    descriptionEn:
      'Two-piece tracksuit in tan: full-zip hoodie with a lined hood, and joggers with an elastic drawstring waist. Wide white stripes down the sleeves and legs, with a small script print on the chest and the leg.',
    colourAr: 'بني فاتح',
    colourEn: 'Tan',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 10,
    images: [
      '/uploads/catalogue/tracksuit-tan-pair.jpg',
    ],
  },
  {
    key: 'tracksuit-black-piped',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 1138.62,
    pricePi: 7,
    category: 'tracksuits',
    titleAr: 'طقم رياضي أسود بحواف بيضاء',
    titleEn: 'Black tracksuit with white piping',
    descriptionAr:
      'طقم رياضي أسود من قطعتين: هودي بسحّاب كامل وقلنسوة وجيب كنغر، وبنطلون رياضي بحزام مطاطي ورباط. حواف بيضاء رفيعة على الكتفين والجيب وجوانب البنطلون.',
    descriptionEn:
      'Two-piece black tracksuit: full-zip hoodie with a lined hood and kangaroo pocket, and joggers with an elastic drawstring waist. Fine white piping along the shoulders, pocket and leg sides.',
    colourAr: 'أسود',
    colourEn: 'Black',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 10,
    images: [
      '/uploads/catalogue/tracksuit-black-piped-front.jpg',
      '/uploads/catalogue/tracksuit-black-piped-hanging.jpg',
    ],
  },
  {
    key: 'tracksuit-brown-piped',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 1138.62,
    pricePi: 7,
    category: 'tracksuits',
    titleAr: 'طقم رياضي بني بحواف بيضاء',
    titleEn: 'Brown tracksuit with white piping',
    descriptionAr:
      'طقم رياضي بلون بني غامق: هودي بسحّاب كامل وقلنسوة، وبنطلون بحزام مطاطي ورباط. حواف بيضاء رفيعة على الأكمام وجوانب البنطلون، وقصة مستقيمة.',
    descriptionEn:
      'Two-piece tracksuit in dark brown: full-zip hoodie with a lined hood, and joggers with an elastic drawstring waist. Fine white piping on the sleeves and leg sides, straight cut.',
    colourAr: 'بني',
    colourEn: 'Brown',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    wholesaleMinQty: 4,
    stock: 10,
    images: [
      '/uploads/catalogue/tracksuit-brown-piped-front.jpg',
    ],
  },
  {
    key: 'cap-black-leather-front',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 162.66,
    pricePi: 1,
    category: 'caps',
    titleAr: 'كاب أسود بواجهة جلدية وطبعة حروف',
    titleEn: 'Black cap with leather front panel',
    descriptionAr:
      'كاب ستة قطع بلون أسود، بواجهة بملمس الجلد وطبعة حروف بارزة عليها، وحافة منحنية. الحجم بيتظبط من ورا.',
    descriptionEn:
      'Six-panel black cap with a leather-feel front panel, raised lettering across it and a curved brim. Adjustable at the back.',
    colourAr: 'أسود',
    colourEn: 'Black',
    sizes: ['مقاس واحد'],
    wholesaleMinQty: 4,
    stock: 20,
    images: [
      '/uploads/catalogue/cap-black-leather-front.jpg',
    ],
  },
  {
    key: 'cap-charcoal-patch',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 162.66,
    pricePi: 1,
    category: 'caps',
    titleAr: 'كاب فحمي برقعة جلدية بنية',
    titleEn: 'Charcoal cap with a brown leather patch',
    descriptionAr:
      'كاب ستة قطع بلون فحمي غامق، برقعة جلدية بنية على الواجهة وحافة منحنية. الحجم بيتظبط من ورا.',
    descriptionEn:
      'Six-panel cap in dark charcoal with a brown leather patch on the front and a curved brim. Adjustable at the back.',
    colourAr: 'فحمي',
    colourEn: 'Charcoal',
    sizes: ['مقاس واحد'],
    wholesaleMinQty: 4,
    stock: 20,
    images: [
      '/uploads/catalogue/cap-charcoal-patch.jpg',
    ],
  },
  {
    key: 'cap-white-patch',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 162.66,
    pricePi: 1,
    category: 'caps',
    titleAr: 'كاب أبيض برقعة جلدية بنية',
    titleEn: 'White cap with a brown leather patch',
    descriptionAr:
      'كاب قطن أبيض برقعة جلدية بنية على الواجهة، خياطة ظاهرة وحافة منحنية. الحجم بيتظبط من ورا.',
    descriptionEn:
      'White cotton cap with a brown leather patch on the front, visible stitching and a curved brim. Adjustable at the back.',
    colourAr: 'أبيض',
    colourEn: 'White',
    sizes: ['مقاس واحد'],
    wholesaleMinQty: 4,
    stock: 20,
    images: [
      '/uploads/catalogue/cap-white-patch.jpg',
    ],
  },
  {
    key: 'cap-cream-black-brim',
    // THE PRICE, in EGP - the one number to edit. The storefront converts it
    // with the deployment's own rate; pricePi is what it must read as there.
    priceEgp: 162.66,
    pricePi: 1,
    category: 'caps',
    titleAr: 'كاب كريمي بحافة سوداء',
    titleEn: 'Cream cap with a black brim',
    descriptionAr:
      'كاب بلون كريمي وحافة سوداء متباينة، بتطريز خطي على الواجهة وفتحات تهوية على التاج. الحجم بيتظبط من ورا.',
    descriptionEn:
      'Cream cap with a contrasting black brim, script embroidery on the front and vent eyelets on the crown. Adjustable at the back.',
    colourAr: 'كريمي',
    colourEn: 'Cream',
    sizes: ['مقاس واحد'],
    wholesaleMinQty: 4,
    stock: 20,
    images: [
      '/uploads/catalogue/cap-cream-black-brim.jpg',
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
    // The shop's own catalogue is not an independent merchant listing; keeping
    // marketplace=false keeps it on the retail/wholesale shelves and out of
    // the merchants section.
    update: { storeName: 'apexai', status: 'approved', marketplace: false },
    create: { userId: seller.id, storeName: 'apexai', status: 'approved', marketplace: false },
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
      retailPrice: item.priceEgp ?? 0,
      wholesalePrice: wholesalePriceEgpFor(item),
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
  // What each stored price actually reads as on this deployment, so a rate that
  // does not match the agreed Pi numbers shows up in the import's own answer.
  const piCheck = catalogue.map((item) => ({
    key: item.key,
    egp: item.priceEgp ?? 0,
    pi: item.priceEgp == null ? null : Math.round(Number(item.priceEgp) / egpPerPi()),
    expected: item.pricePi,
    wholesaleEgp: wholesalePriceEgpFor(item),
    wholesalePi: Math.max(1, Math.round(wholesalePriceEgpFor(item) / egpPerPi())),
  }));
  return {
    seller: seller.email,
    hidden: hidden.count,
    created,
    updated,
    activeProducts: active,
    rateEgpPerPi: egpPerPi(),
    piCheck,
  };
}
