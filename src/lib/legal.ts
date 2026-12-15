/**
 * Text for the public legal pages (/privacy and /terms, plus their /en twins).
 *
 * Written from what the app actually stores and does. The operator's name,
 * address and contact email are filled in for both languages; the renderer
 * still highlights anything wrapped in square brackets, so a future placeholder
 * stays impossible to miss before the app is submitted for listing.
 */

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type LegalDoc = {
  title: string;
  updated: string;
  sections: LegalSection[];
};

const UPDATED_AR = 'آخر تحديث: 15 ديسمبر 2026';
const UPDATED_EN = 'Last updated: 15 December 2026';

export const privacy: { ar: LegalDoc; en: LegalDoc } = {
  ar: {
    title: 'سياسة الخصوصية',
    updated: UPDATED_AR,
    sections: [
      {
        heading: 'مين بيشغّل apexai',
        paragraphs: [
          'apexai سوق إلكتروني للملابس بسعر قطاعي وبسعر جملة، بيجمع تجار مستقلين ومشترين في مكان واحد. المشغّل: وليد امام، القاهرة، مصر، وللتواصل: tyhamam290@gmail.com.',
        ],
      },
      {
        heading: 'البيانات اللي بنجمعها',
        bullets: [
          'بيانات الحساب: الاسم، البريد الإلكتروني، كلمة السر مشفّرة (scrypt، ومش بنقدر نقراها)، رقم الموبايل لو أدخلته، نوع الحساب (مشتري أو تاجر)، وتاريخ إنشاء الحساب.',
          'بيانات التاجر: اسم المتجر وحالة اعتماد الحساب.',
          'بيانات الطلبات: عنوان التوصيل، رقم الموبايل، المنتجات اللي طلبتها بالمقاس واللون والكمية، سعر الوحدة، الإجمالي، حالة الطلب، تاريخ الطلب، وطريقة الدفع.',
          'بيانات الدفع بـ Pi: معرّف Pi الخاص بك عندنا (uid)، واسم مستخدم Pi لو وافقت على مشاركته، ومعرّف عملية الدفع على شبكة Pi ورقم المعاملة (txid)، وتاريخ الدفع. إحنا مش بنشوف ولا بنخزّن مفاتيح محفظتك ولا رصيدك.',
          'بيانات فنية: كوكيز الجلسة والسلة واللغة (تفاصيلها تحت).',
          'مش بنجمع: مفيش تحليلات زيارات، ولا إعلانات، ولا أدوات تتبّع من طرف تالت في التطبيق.',
        ],
      },
      {
        heading: 'الكوكيز',
        bullets: [
          'apexai_session: كوكي تسجيل الدخول، httpOnly، بتنتهي بعد 30 يوم من تسجيل الدخول.',
          'apexai_cart: كوكي السلة اللي بتخزّن المنتجات والمقاسات والكميات، httpOnly، 30 يوم.',
          'apexai_lang: كوكي اللغة (عربي أو إنجليزي).',
        ],
        paragraphs: [
          'مفيش كوكيز دعاية أو تتبّع. لو منعت الكوكيز في المتصفح، مش هتقدر تسجل دخول أو تحتفظ بالسلة.',
        ],
      },
      {
        heading: 'ليه بنحتاج البيانات دي',
        bullets: [
          'تشغيل الحساب وتسجيل الدخول، والحفاظ على جلستك آمنة.',
          'تنفيذ الطلبات وتوصيلها، وتقسيم الطلب على التجار المسؤولين عن المنتجات.',
          'حساب عمولة apexai ومستحقات كل تاجر (صافي الطلب بعد العمولة).',
          'مطابقة الدفع بـ Pi مع الطلب، ومنع تكرار الدفع أو التحايل عليه.',
          'الرد على طلباتك وشكاويك، والامتثال لأي التزام قانوني أو محاسبي.',
        ],
      },
      {
        heading: 'مين بيشوف بياناتك',
        bullets: [
          'التاجر المسؤول عن الجزء بتاعك في الطلب: بيشوف اسمك، عنوان التوصيل، رقم الموبايل، والمنتجات المطلوبة عنده، عشان يجهّز الطلب ويوصّله. التاجر مش بيشوف بيانات حسابك التانية ولا طلباتك من تجار تانيين.',
          'شبكة Pi (api.minepi.com): بنستخدمها للتحقق من تسجيل الدخول بحساب Pi ولمعالجة المدفوعات بـ Pi. تعامل Pi مع بياناتك بيخضع لشروط وسياسة خصوصية Pi Network.',
          'Vercel: استضافة الموقع. Neon: استضافة قاعدة بيانات PostgreSQL اللي فيها البيانات.',
          'شركة توصيل أو محصّل: مفيش شركة توصيل مربوطة بالتطبيق دلوقتي، والتوصيل بيتفق عليه مع التاجر أو المشغّل. الدفع بـ Pi بيتم على شبكة Pi، ومفيش تحصيل نقدي من خلال التطبيق.',
          'الجهات الرسمية: لو مطلوب مننا قانونًا نشارك البيانات.',
        ],
        paragraphs: ['مفيش بيع لبياناتك، ومفيش مشاركة مع جهات إعلانية.'],
      },
      {
        heading: 'مدة الاحتفاظ',
        paragraphs: [
          'مفيش حذف تلقائي للحسابات أو الطلبات. بيانات الحساب والطلبات بتفضل لحد ما تطلب حذفها أو المشغّل يحذفها. كوكيز الجلسة والسلة بتنتهي بعد 30 يوم، وجلسات الدخول بتنتهي بعد 30 يوم.',
          'لو طلبت حذف حسابك، بنحذف بياناتك الشخصية (الاسم، البريد، الموبايل، العنوان). بنحتفظ بسجلات الطلبات اللازمة للمحاسبة والمراجعة القانونية، من غير بيانات شخصية مش لازمة.',
        ],
      },
      {
        heading: 'حقوقك',
        paragraphs: [
          'تقدر تطلب نسخة من بياناتك، أو تصحيحها، أو حذف حسابك، أو الاعتراض على استخدام معيّن، عن طريق tyhamam290@gmail.com. بنرد على الطلبات خلال 30 يوم.',
        ],
      },
      {
        heading: 'الأمان',
        bullets: [
          'كلمات السر متخزّنة بصيغة مشفّرة (scrypt) ومش ممكن استرجاعها.',
          'الجلسات متخزّنة في قاعدة البيانات والكوكي httpOnly، والموقع بيشتغل على HTTPS.',
          'مفتاح Pi السري موجود على السيرفر بس، ومش بيتبعت للمتصفح.',
        ],
      },
      {
        heading: 'الأطفال',
        paragraphs: [
          'الخدمة مش موجهة للأطفال أقل من 13 سنة، ومش بنجمع بيانات منهم عن قصد.',
        ],
      },
      {
        heading: 'تغييرات على السياسة',
        paragraphs: ['لو غيرنا السياسة، بنحدّث تاريخ آخر تحديث فوق الصفحة.'],
      },
      {
        heading: 'التواصل',
        paragraphs: ['لأي سؤال عن الخصوصية: tyhamam290@gmail.com — القاهرة، مصر.'],
      },
    ],
  },
  en: {
    title: 'Privacy Policy',
    updated: UPDATED_EN,
    sections: [
      {
        heading: 'Who runs apexai',
        paragraphs: [
          'apexai is a clothing marketplace with a retail section and a wholesale section, bringing independent sellers and buyers together. Operator: Walid emam, Cairo, Egypt, contact: tyhamam290@gmail.com.',
        ],
      },
      {
        heading: 'What we store',
        bullets: [
          'Account data: name, email address, a hashed password (scrypt, we cannot read it), phone number if you provide one, account type (customer or seller) and the account creation date.',
          'Seller data: store name and approval status.',
          'Order data: delivery address, phone number, the items you ordered with size, colour and quantity, unit price, order total, order status, order date and payment method.',
          'Pi payment data: your app-specific Pi id (uid), your Pi username if you agree to share it, the Pi payment identifier, the blockchain transaction id (txid) and the payment date. We never see or store your wallet keys or your Pi balance.',
          'Technical data: the session, cart and language cookies described below.',
          'We do not collect: no analytics, no advertising, no third-party tracking in the app.',
        ],
      },
      {
        heading: 'Cookies',
        bullets: [
          'apexai_session: the sign-in cookie, httpOnly, expires 30 days after you sign in.',
          'apexai_cart: stores your cart lines (products, sizes, colours, quantities), httpOnly, 30 days.',
          'apexai_lang: remembers whether you read the site in Arabic or English.',
        ],
        paragraphs: [
          'There are no advertising or tracking cookies. Blocking cookies means you cannot sign in or keep a cart.',
        ],
      },
      {
        heading: 'Why we need it',
        bullets: [
          'To run your account and keep your session secure.',
          'To fulfil and deliver orders, and to split one order across the sellers who own the items.',
          "To calculate apexai's commission and each seller's payout (the order subtotal minus commission).",
          'To match a Pi payment to the right order and to prevent duplicate or fraudulent payments.',
          'To answer your questions and complaints, and to meet legal and accounting obligations.',
        ],
      },
      {
        heading: 'Who sees your data',
        bullets: [
          'The seller responsible for your part of an order sees your name, delivery address, phone number and the items you bought from them, so they can prepare and deliver it. Sellers do not see your account details or your orders from other sellers.',
          'Pi Network (api.minepi.com): used to verify Pi sign-in and to process Pi payments. Pi Network handles that data under its own terms and privacy policy.',
          'Vercel: website hosting. Neon: managed PostgreSQL database hosting where the data lives.',
          'Delivery and collection: no courier is integrated with the app today, and delivery is arranged with the seller or the operator. Payment happens on the Pi Network, so there is no cash collection through the app.',
          'Authorities: where we are legally required to disclose.',
        ],
        paragraphs: ['We do not sell your data and we do not share it with advertisers.'],
      },
      {
        heading: 'How long we keep it',
        paragraphs: [
          'Nothing is deleted automatically. Account and order data stays until you ask for deletion or the operator removes it. Session and cart cookies expire after 30 days, and sign-in sessions expire after 30 days.',
          'If you ask us to delete your account we remove your personal data (name, email, phone, address). We keep the order records needed for accounting and legal review, without personal details that are not needed.',
        ],
      },
      {
        heading: 'Your rights',
        paragraphs: [
          'You can ask for a copy of your data, ask us to correct it, ask us to delete your account, or object to a particular use, by writing to tyhamam290@gmail.com. We answer within 30 days.',
        ],
      },
      {
        heading: 'Security',
        bullets: [
          'Passwords are stored hashed with scrypt and cannot be recovered.',
          'Sessions live in the database and in an httpOnly cookie, and the site runs over HTTPS.',
          'The Pi server API key stays on the server and is never sent to the browser.',
        ],
      },
      {
        heading: 'Children',
        paragraphs: [
          'The service is not directed to children under 13, and we do not knowingly collect their data.',
        ],
      },
      {
        heading: 'Changes',
        paragraphs: ['If this policy changes, the date at the top of the page changes with it.'],
      },
      {
        heading: 'Contact',
        paragraphs: ['Privacy questions: tyhamam290@gmail.com — Cairo, Egypt.'],
      },
    ],
  },
};

export const terms: { ar: LegalDoc; en: LegalDoc } = {
  ar: {
    title: 'شروط الاستخدام',
    updated: UPDATED_AR,
    sections: [
      {
        heading: 'مين بيشغّل الخدمة',
        paragraphs: [
          'apexai منصة إلكترونية بتعرض منتجات تجار مستقلين للبيع بالقطاعي وبالجملة. المشغّل: وليد امام، القاهرة، مصر، tyhamam290@gmail.com.',
        ],
      },
      {
        heading: 'قبول الشروط',
        paragraphs: [
          'استخدامك للموقع أو إنشاء حساب أو عمل طلب معناه إنك موافق على الشروط دي وعلى سياسة الخصوصية. لو مش موافق، متستخدمش الموقع.',
        ],
      },
      {
        heading: 'الحساب',
        bullets: [
          'لازم تكون بياناتك صحيحة ومحدّثة، وإنك مسؤول عن سرية كلمة السر وعن أي نشاط على حسابك.',
          'الحساب شخصي، وممنوع استخدامه للغير.',
          'للمشغّل الحق في إيقاف أو إلغاء أي حساب أو منع الوصول للموقع لو فيه مخالفة للشروط أو محاولة تحايل أو إساءة استخدام.',
        ],
      },
      {
        heading: 'التجار مستقلين',
        paragraphs: [
          'apexai منصة بتوصل المشتري بالتاجر، ومش طرف بائع. كل تاجر مسؤول لوحده عن منتجاته ووصفها وصورها ومخزونها وأسعارها وتجهيز الطلبات وتسليمها، وعن أي التزام ضريبي أو قانوني على بيعه. apexai مش مسؤولة عن جودة المنتجات أو مطابقتها للوصف أو تأخير التسليم.',
        ],
      },
      {
        heading: 'الأسعار والعمولة',
        bullets: [
          'الأسعار الأساسية بالجنيه المصري، وبتتعرض في المتجر بالـ Pi حسب سعر الصرف المضبوط. سعر الصرف بيتثبت على الطلب وقت إنشائه، فتغييره بعد كده مش بيأثر على الطلبات القديمة.',
          'كل منتج له سعر قطاعي وسعر جملة، وسعر الجملة بيتطبق تلقائيًا لما إجمالي كمية المنتج في السلة يوصل الحد الأدنى المحدد من التاجر.',
          'apexai بتاخد عمولة 7% على الطلبات المسلّمة، بتتحسب على قيمة منتجات كل تاجر في الطلب، وصافي التاجر = قيمة منتجاته ناقص العمولة.',
          'العمولة بتتثبّت على الطلب وقت إنشائه، فتغيير النسبة بعد كده مش بيأثر على الطلبات القديمة.',
        ],
      },
      {
        heading: 'الدفع',
        bullets: [
          'الدفع بـ Pi هو الطريقة الوحيدة على المتجر ده. مفيش دفع عند الاستلام ولا بوابات دفع تانية.',
          'الدفع بيتم على شبكة Pi من داخل Pi Browser، وبيخضع لشروط Pi Network وسياساتها. إحنا مش بنشوف مفاتيح محفظتك ولا رصيدك، والطلب بيتعلّم إنه مدفوع بعد ما سيرفر التطبيق يأكد الدفعة مع شبكة Pi.',
          'المتجر في مرحلته الأولى، والأسعار وسعر الصرف قابلين للتعديل. أي تعديل بيتم قبل إنشاء الطلب، مش بعده.',
          'مفيش بوابات دفع تانية مربوطة بالتطبيق.',
        ],
      },
      {
        heading: 'التوصيل',
        paragraphs: [
          'التوصيل بيتفق عليه مع التاجر أو المشغّل، ومفيش شركة شحن مربوطة بالتطبيق. مدة ورسوم التوصيل (لو فيه) بيحددها التاجر أو المشغّل.',
        ],
      },
      {
        heading: 'الإلغاء والاسترجاع',
        bullets: [
          'الطلب ممكن يتلغي قبل التسليم عن طريق التاجر أو الإدارة، ووقتها المخزون بيرجع والعمولة بتتصفّر.',
          'بعد التسليم الطلب بيتقفل ومش ممكن يتلغي من التطبيق.',
          'الاسترجاع أو الاستبدال مش متاح من داخل التطبيق دلوقتي؛ لأي طلب استرجاع تواصل معنا على tyhamam290@gmail.com وهنراجع الطلب مع التاجر.',
        ],
      },
      {
        heading: 'المنتجات الممنوعة',
        paragraphs: [
          'ممنوع عرض أو بيع أي حاجة مخالفة للقانون المصري، ومنها على سبيل المثال: منتجات مقلّدة أو مغشوشة، أسلحة، مخدرات أو أدوية، مواد إباحية، حيوانات حيّة، عملات أو أدوات مالية، أو بيانات شخصية وأرقام موبايلات للبيع. للمشغّل الحق في إزالة أي منتج أو حساب يخالف ذلك.',
        ],
      },
      {
        heading: 'المحتوى والصور',
        paragraphs: [
          'التاجر مسؤول عن ملكية الصور والنصوص اللي بيرفعها وعن دقتها، وبيوافق إن apexai تعرضها في المتجر.',
        ],
      },
      {
        heading: 'حدود المسؤولية',
        paragraphs: [
          'الخدمة مقدّمة "كما هي". بنحاول نخلي الموقع شغّال وآمن، بس مش بنضمن إنه هيبقى متاح بدون توقف أو أخطاء. مسؤوليتنا في أي نزاع محدودة بقيمة الطلب محل النزاع.',
        ],
      },
      {
        heading: 'تغييرات على الشروط',
        paragraphs: [
          'لو الشروط اتغيرت، بنحدّث التاريخ فوق الصفحة، والاستمرار في استخدام الموقع بعد التغيير معناه موافقتك.',
        ],
      },
      {
        heading: 'القانون الواجب التطبيق',
        paragraphs: ['الشروط دي بتخضع لقوانين جمهورية مصر العربية.'],
      },
      {
        heading: 'التواصل',
        paragraphs: ['لأي استفسار: tyhamam290@gmail.com — القاهرة، مصر.'],
      },
    ],
  },
  en: {
    title: 'Terms of Service',
    updated: UPDATED_EN,
    sections: [
      {
        heading: 'Who runs the service',
        paragraphs: [
          'apexai is an online marketplace that lists products from independent sellers at retail and wholesale prices. Operator: Walid emam, Cairo, Egypt, tyhamam290@gmail.com.',
        ],
      },
      {
        heading: 'Accepting these terms',
        paragraphs: [
          'Using the site, creating an account or placing an order means you accept these terms and the privacy policy. If you do not accept them, please do not use the site.',
        ],
      },
      {
        heading: 'Your account',
        bullets: [
          'Your details must be accurate and current, and you are responsible for keeping your password secret and for activity on your account.',
          'An account is personal and may not be used by someone else.',
          'The operator may suspend or close any account, or block access, for breaking these terms, attempting fraud, or misusing the service.',
        ],
      },
      {
        heading: 'Sellers are independent',
        paragraphs: [
          'apexai connects buyers with sellers and is not the seller of the products. Each seller is responsible for their products, descriptions, images, stock, prices, order preparation and delivery, and for any tax or legal obligation on their sales. apexai is not responsible for product quality, whether a product matches its description, or late delivery.',
        ],
      },
      {
        heading: 'Prices and commission',
        bullets: [
          'Prices are set in Egyptian pounds and shown in the store in Pi at the exchange rate configured for this deployment. The rate is fixed on an order when it is created, so a later change does not affect existing orders.',
          "Every product has a retail price and a wholesale price. The wholesale price applies automatically once the product's total quantity in the cart reaches the seller's minimum.",
          "apexai takes a 7% commission on delivered orders, calculated on the value of each seller's items in the order; the seller's payout is those items minus the commission.",
          'The commission is fixed on the order when it is placed, so changing the rate later does not affect existing orders.',
        ],
      },
      {
        heading: 'Payment',
        bullets: [
          'Pi is the only payment method on this store. There is no cash on delivery and no other payment gateway.',
          'Payment is made on the Pi Network from inside Pi Browser and is subject to the Pi Network terms and policies. We never see your wallet keys or your balance. An order is marked paid only after the app server confirms the payment with the Pi Network.',
          'The store is in its first phase: prices and the Pi rate may change. Any change applies to orders created after it, never to an order already placed.',
          'No other payment provider is connected to the app.',
        ],
      },
      {
        heading: 'Delivery',
        paragraphs: [
          'Delivery is arranged with the seller or the operator; no courier is integrated with the app. Delivery time and any delivery fee are set by the seller or the operator.',
        ],
      },
      {
        heading: 'Cancellation and returns',
        bullets: [
          'An order can be cancelled before delivery by the seller or by the operator; stock is returned and the commission is zeroed.',
          'Once delivered, an order is locked and cannot be cancelled from the app.',
          'Returns and exchanges are not available inside the app today. For a return, write to tyhamam290@gmail.com and we will review the order with the seller.',
        ],
      },
      {
        heading: 'Prohibited items',
        paragraphs: [
          'Listing or selling anything that breaks Egyptian law is prohibited, including for example: counterfeit or fake products, weapons, drugs or medicines, pornography, live animals, currencies or financial instruments, or personal data and phone numbers for sale. The operator may remove any product or account that does this.',
        ],
      },
      {
        heading: 'Content and images',
        paragraphs: [
          'The seller is responsible for owning the images and text they upload and for their accuracy, and agrees that apexai may display them in the store.',
        ],
      },
      {
        heading: 'Limits of liability',
        paragraphs: [
          'The service is provided as it is. We try to keep the site working and secure but do not guarantee it will be available without interruption or errors. Our liability in any dispute is limited to the value of the order in question.',
        ],
      },
      {
        heading: 'Changes to these terms',
        paragraphs: [
          'If these terms change, the date at the top of the page changes with them, and continuing to use the site means you accept the change.',
        ],
      },
      {
        heading: 'Governing law',
        paragraphs: ['These terms are governed by the laws of the Arab Republic of Egypt.'],
      },
      {
        heading: 'Contact',
        paragraphs: ['Questions: tyhamam290@gmail.com — Cairo, Egypt.'],
      },
    ],
  },
};
