/**
 * Demo seed for apexai. Resets marketplace data and recreates realistic sample content.
 * Run: npm run db:seed
 */
import { PrismaClient } from '@prisma/client';
import { randomBytes, scryptSync } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

const D = (value) => value;

/**
 * Password for every demo account. Comes from the environment so the repository
 * never carries a working password; with DEMO_PASSWORD unset (local dev only)
 * a random one is generated and written to .localdb/demo-credentials.txt.
 */
const DEMO_PASSWORD = (process.env.DEMO_PASSWORD ?? '').trim() || randomBytes(12).toString('base64url');
const demoGenerated = !(process.env.DEMO_PASSWORD ?? '').trim();

function writeDemoCredentials() {
  if (!demoGenerated) return;
  try {
    mkdirSync('.localdb', { recursive: true });
    writeFileSync('.localdb/demo-credentials.txt', `DEMO_PASSWORD=${DEMO_PASSWORD}\n`, { mode: 0o600 });
    console.log('demo password written to .localdb/demo-credentials.txt');
  } catch {
    console.log('demo password generated but could not be written to .localdb (read-only filesystem)');
  }
}

/**
 * Fills the database with demo content. Imported by the /api/seed route so a
 * fresh deployment can be seeded from a browser, and run directly by
 * `npm run db:seed`.
 */
export async function seedDatabase(prisma = new PrismaClient()) {
  console.log('clearing demo data...');
  await prisma.orderItem.deleteMany();
  await prisma.sellerOrder.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.session.deleteMany();
  await prisma.sellerProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.category.deleteMany();
  await prisma.setting.deleteMany();

  console.log('settings...');
  await prisma.setting.create({ data: { key: 'commission_rate', value: '7' } });

  console.log('categories...');
  const categories = {};
  for (const category of [
    { slug: 'tshirts', nameAr: 'تيشيرتات', nameEn: 'T-shirts' },
    { slug: 'hoodies', nameAr: 'هوديز وسويتشيرتات', nameEn: 'Hoodies' },
    { slug: 'pants', nameAr: 'بناطيل', nameEn: 'Trousers' },
    { slug: 'jackets', nameAr: 'جاكيتات', nameEn: 'Jackets' },
    { slug: 'shoes', nameAr: 'أحذية', nameEn: 'Shoes' },
    { slug: 'accessories', nameAr: 'كابات وإكسسوارات', nameEn: 'Caps & accessories' },
  ]) {
    categories[category.slug] = await prisma.category.create({ data: category });
  }

  console.log('users...');
  const admin = await prisma.user.create({
    data: {
      name: 'إدارة apexai',
      email: 'admin@apexai.test',
      passwordHash: hashPassword(DEMO_PASSWORD),
      phone: '01000000000',
      role: 'admin',
    },
  });

  const sellerUser1 = await prisma.user.create({
    data: {
      name: 'هدى الشربيني',
      email: 'seller@apexai.test',
      passwordHash: hashPassword(DEMO_PASSWORD),
      phone: '01011112222',
      role: 'seller',
      sellerProfile: { create: { storeName: 'بيت الأناقة', status: 'approved', marketplace: true, governorate: 'القاهرة' } },
    },
  });

  const sellerUser2 = await prisma.user.create({
    data: {
      name: 'كريم عبد الله',
      email: 'nile@apexai.test',
      passwordHash: hashPassword(DEMO_PASSWORD),
      phone: '01033334444',
      role: 'seller',
      sellerProfile: { create: { storeName: 'أزياء النيل', status: 'approved', marketplace: true, governorate: 'الجيزة' } },
    },
  });

  await prisma.user.create({
    data: {
      name: 'منى فتحي',
      email: 'harir@apexai.test',
      passwordHash: hashPassword(DEMO_PASSWORD),
      phone: '01055556666',
      role: 'seller',
      sellerProfile: { create: { storeName: 'متجر الحرير', status: 'pending' } },
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: 'وليد امام',
      email: 'customer@apexai.test',
      passwordHash: hashPassword(DEMO_PASSWORD),
      phone: '01000000001',
      role: 'customer',
    },
  });

  const customer2 = await prisma.user.create({
    data: {
      name: 'سارة منصور',
      email: 'sara@apexai.test',
      passwordHash: hashPassword(DEMO_PASSWORD),
      phone: '01277778888',
      role: 'customer',
    },
  });

  console.log('products...');
  const catalog = [
    {
      sellerId: sellerUser2.id, category: 'tshirts',
      titleAr: 'تيشيرت أوفرسايز أبيض', titleEn: 'Oversized white t-shirt',
      description: 'تيشيرت أوفرسايز قطن 100% برقبة دائرية، قماش 180 جرام مش شفاف. مناسب للبس اليومي.',
      retailPrice: 320, wholesalePrice: 210, wholesaleMinQty: 6, stock: 120,
      sizes: ['M', 'L', 'XL', 'XXL'], colors: ['أبيض', 'أسود'], image: 'shirt-white.jpg',
    },
    {
      sellerId: sellerUser2.id, category: 'tshirts',
      titleAr: 'تيشيرت بولو كحلي', titleEn: 'Navy polo shirt',
      description: 'بولو بيكيه كحلي بأزرار قصيرة وياقة مقواة، قصة شبابية مريحة.',
      retailPrice: 380, wholesalePrice: 250, wholesaleMinQty: 6, stock: 90,
      sizes: ['M', 'L', 'XL'], colors: ['كحلي', 'رمادي'], image: 'shirt-navy.jpg',
    },
    {
      sellerId: sellerUser2.id, category: 'tshirts',
      titleAr: 'تيشيرت مخطط أزرق', titleEn: 'Blue striped t-shirt',
      description: 'تيشيرت مخطط بخطوط عرضية أزرق وأبيض، قطن خفيف للصيف.',
      retailPrice: 350, wholesalePrice: 230, wholesaleMinQty: 6, stock: 80,
      sizes: ['M', 'L', 'XL'], colors: ['أزرق', 'رمادي'], image: 'shirt-stripe.jpg',
    },
    {
      sellerId: sellerUser1.id, category: 'hoodies',
      titleAr: 'هودي أوفرسايز رمادي', titleEn: 'Oversized grey hoodie',
      description: 'هودي أوفرسايز قماش ميلتون ثقيل بجيب كنجر وكابوشة مبطنة.',
      retailPrice: 650, wholesalePrice: 460, wholesaleMinQty: 4, stock: 60,
      sizes: ['M', 'L', 'XL', 'XXL'], colors: ['رمادي', 'أسود'], image: 'hoodie-gray.jpg',
    },
    {
      sellerId: sellerUser1.id, category: 'hoodies',
      titleAr: 'سويتشيرت أسود', titleEn: 'Black sweatshirt',
      description: 'سويتشيرت أسود بقصة مستقيمة وقماش داخلي مبطن، مناسب للشتا.',
      retailPrice: 580, wholesalePrice: 410, wholesaleMinQty: 4, stock: 55,
      sizes: ['M', 'L', 'XL'], colors: ['أسود', 'كحلي'], image: 'hoodie-black.jpg',
    },
    {
      sellerId: sellerUser2.id, category: 'pants',
      titleAr: 'بنطلون كارجو كاكي', titleEn: 'Khaki cargo pants',
      description: 'بنطلون كارجو بجيوب جانبية وقصة واسعة، قماش متين.',
      retailPrice: 520, wholesalePrice: 370, wholesaleMinQty: 4, stock: 70,
      sizes: ['30', '32', '34', '36'], colors: ['كاكي', 'أسود'], image: 'pants-khaki.jpg',
    },
    {
      sellerId: sellerUser2.id, category: 'pants',
      titleAr: 'بنطلون واسع أسود', titleEn: 'Wide black trousers',
      description: 'بنطلون واسع أسود بقماش مطاط خفيف، ينفع للشغل والخروج.',
      retailPrice: 490, wholesalePrice: 350, wholesaleMinQty: 4, stock: 65,
      sizes: ['30', '32', '34', '36'], colors: ['أسود'], image: 'pants-black.jpg',
    },
    {
      sellerId: sellerUser1.id, category: 'jackets',
      titleAr: 'جاكيت طويل أسود', titleEn: 'Long black jacket',
      description: 'جاكيت طويل أسود بقماش ثقيل وبطانة داخلية، قصة أوفرسايز.',
      retailPrice: 980, wholesalePrice: 740, wholesaleMinQty: 3, stock: 30,
      sizes: ['M', 'L', 'XL'], colors: ['أسود', 'كحلي'], image: 'abaya-black.jpg',
    },
    {
      sellerId: sellerUser1.id, category: 'jackets',
      titleAr: 'جاكيت بيج خفيف', titleEn: 'Light beige jacket',
      description: 'جاكيت بيج خفيف بأكمام واسعة، مناسب للربيع.',
      retailPrice: 890, wholesalePrice: 650, wholesaleMinQty: 3, stock: 25,
      sizes: ['M', 'L', 'XL'], colors: ['بيج'], image: 'abaya-sand.jpg',
    },
    {
      sellerId: sellerUser2.id, category: 'shoes',
      titleAr: 'سنيكرز أبيض', titleEn: 'White sneakers',
      description: 'سنيكرز أبيض بنعل مرن وخفيف، مناسب للاستخدام اليومي.',
      retailPrice: 1150, wholesalePrice: 850, wholesaleMinQty: 2, stock: 40,
      sizes: ['40', '41', '42', '43', '44'], colors: ['أبيض', 'رمادي'], image: 'shoe-white.jpg',
    },
    {
      sellerId: sellerUser1.id, category: 'accessories',
      titleAr: 'كاب قطن سيدج', titleEn: 'Sage cotton cap',
      description: 'كاب قطن لون سيدج بقفل خلفي قابل للتعديل.',
      retailPrice: 220, wholesalePrice: 140, wholesaleMinQty: 10, stock: 150,
      sizes: ['مقاس واحد'], colors: ['سيدج', 'أسود'], image: 'cap-sage.jpg',
    },
    {
      sellerId: sellerUser1.id, category: 'accessories',
      titleAr: 'شنطة كروس بني', titleEn: 'Tan crossbody bag',
      description: 'شنطة كروس بجلد صناعي لون بني، بحزام كتف قابل للتعديل وجيب داخلي.',
      retailPrice: 420, wholesalePrice: 300, wholesaleMinQty: 5, stock: 45,
      sizes: ['مقاس واحد'], colors: ['بني', 'أسود'], image: 'bag-tan.jpg',
    },
  ];

  const products = [];
  for (const [index, item] of catalog.entries()) {
    const product = await prisma.product.create({
      data: {
        sellerId: item.sellerId,
        categoryId: categories[item.category].id,
        titleAr: item.titleAr,
        titleEn: item.titleEn,
        description: item.description,
        retailPrice: D(item.retailPrice),
        wholesalePrice: D(item.wholesalePrice),
        wholesaleMinQty: item.wholesaleMinQty,
        stock: item.stock,
        status: 'active',
        createdAt: new Date(Date.now() - index * 36e5),
        images: { create: [{ url: `/uploads/seed/${item.image}`, position: 0 }] },
        variants: {
          create: item.sizes.flatMap((size, sizeIndex) =>
            item.colors.map((color, colorIndex) => ({
              size,
              color,
              position: sizeIndex * 10 + colorIndex,
            })),
          ),
        },
      },
    });
    products.push(product);
  }

  console.log('sample orders...');
  // Order 1: wholesale (6 pieces of the oversized tee) delivered -> shows up in the seller balance.
  const order1 = await prisma.order.create({
    data: {
      customerId: customer.id,
      address: '١٢ شارع مصطفى النحاس، مدينة نصر، القاهرة',
      phone: '01000000001',
      total: 1260,
      status: 'delivered',
      paymentMethod: 'cod',
      currency: 'EGP',
      createdAt: new Date(Date.now() - 3 * 864e5),
    },
  });
  const sellerOrder1 = await prisma.sellerOrder.create({
    data: {
      orderId: order1.id,
      sellerId: sellerUser2.id,
      subtotal: 1260,
      commissionRate: 7,
      commissionAmount: 88.2,
      sellerNet: 1171.8,
      status: 'delivered',
      createdAt: new Date(Date.now() - 3 * 864e5),
      items: {
        create: [
          {
            productId: products[0].id,
            productTitle: products[0].titleAr,
            size: 'L',
            color: 'أبيض',
            qty: 4,
            unitPrice: 210,
            priceType: 'wholesale',
            lineTotal: 840,
          },
          {
            productId: products[0].id,
            productTitle: products[0].titleAr,
            size: 'XL',
            color: 'أسود',
            qty: 2,
            unitPrice: 210,
            priceType: 'wholesale',
            lineTotal: 420,
          },
        ],
      },
    },
  });

  // Order 2: two sellers in one order, pending.
  const order2 = await prisma.order.create({
    data: {
      customerId: customer2.id,
      address: '٧ شارع الجيش، المنصورة، الدقهلية',
      phone: '01277778888',
      total: 1800,
      status: 'pending',
      paymentMethod: 'cod',
      currency: 'EGP',
      createdAt: new Date(Date.now() - 6 * 36e5),
    },
  });
  await prisma.sellerOrder.create({
    data: {
      orderId: order2.id,
      sellerId: sellerUser1.id,
      subtotal: 650,
      commissionRate: 7,
      commissionAmount: 45.5,
      sellerNet: 604.5,
      status: 'pending',
      items: {
        create: [
          {
            productId: products[3].id,
            productTitle: products[3].titleAr,
            size: 'L',
            color: 'رمادي',
            qty: 1,
            unitPrice: 650,
            priceType: 'retail',
            lineTotal: 650,
          },
        ],
      },
    },
  });
  await prisma.sellerOrder.create({
    data: {
      orderId: order2.id,
      sellerId: sellerUser2.id,
      subtotal: 1150,
      commissionRate: 7,
      commissionAmount: 80.5,
      sellerNet: 1069.5,
      status: 'pending',
      items: {
        create: [
          {
            productId: products[9].id,
            productTitle: products[9].titleAr,
            size: '42',
            color: 'أبيض',
            qty: 1,
            unitPrice: 1150,
            priceType: 'retail',
            lineTotal: 1150,
          },
        ],
      },
    },
  });

  // Keep stock consistent with the seeded orders.
  await prisma.product.update({ where: { id: products[0].id }, data: { stock: { decrement: 6 } } });
  await prisma.product.update({ where: { id: products[3].id }, data: { stock: { decrement: 1 } } });
  await prisma.product.update({ where: { id: products[9].id }, data: { stock: { decrement: 1 } } });

  const counts = {
    users: await prisma.user.count(),
    products: await prisma.product.count(),
    orders: await prisma.order.count(),
    sellerOrders: await prisma.sellerOrder.count(),
  };
  console.log('seed done', counts);
  console.log('accounts: admin@ / seller@ / nile@ / harir@ / customer@ / sara@apexai.test');
  writeDemoCredentials();
}

if (process.argv[1] && process.argv[1].endsWith('seed.mjs')) {
  const client = new PrismaClient();
  seedDatabase(client)
    .catch((error) => {
      console.error(error);
      process.exit(1);
    })
    .finally(async () => {
      await client.$disconnect();
    });
}
