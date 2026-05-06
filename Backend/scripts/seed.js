import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {
  User,
  Category,
  Product,
  Address,
  Cart,
  Wishlist,
  Order,
  Payment,
  Review,
  Coupon,
  Notification,
  Counter,
  computeProductDiscount,
} from '../src/models/index.js';

function requireMongoUri() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is missing in .env');
  }
  return uri;
}

async function upsertOne(model, filter, update) {
  return model.findOneAndUpdate(filter, update, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
}

async function seed() {
  const uri = requireMongoUri();
  await mongoose.connect(uri);

  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const customerPasswordHash = await bcrypt.hash('Customer@123', 10);

  const admin = await upsertOne(
    User,
    { email: 'admin@seedstore.com' },
    {
      name: 'Seed Admin',
      email: 'admin@seedstore.com',
      phone: '03000000001',
      passwordHash: adminPasswordHash,
      role: 'admin',
      isVerified: true,
      avatar: 'https://cdn.example.com/users/admin.png',
      loyaltyPoints: 0,
    }
  );

  const customer = await upsertOne(
    User,
    { email: 'customer@seedstore.com' },
    {
      name: 'Seed Customer',
      email: 'customer@seedstore.com',
      phone: '03000000002',
      passwordHash: customerPasswordHash,
      role: 'customer',
      isVerified: true,
      avatar: 'https://cdn.example.com/users/customer.png',
      loyaltyPoints: 120,
    }
  );

  const groceries = await upsertOne(
    Category,
    { slug: 'groceries' },
    {
      name: 'Groceries',
      slug: 'groceries',
      parentId: null,
      image: 'https://cdn.example.com/categories/groceries.png',
      icon: 'cart',
      sortOrder: 1,
      isActive: true,
      productCount: 0,
    }
  );

  const snacks = await upsertOne(
    Category,
    { slug: 'snacks' },
    {
      name: 'Snacks',
      slug: 'snacks',
      parentId: groceries._id,
      image: 'https://cdn.example.com/categories/snacks.png',
      icon: 'chips',
      sortOrder: 2,
      isActive: true,
      productCount: 0,
    }
  );

  const oliveOil = await upsertOne(
    Product,
    { slug: 'organic-olive-oil' },
    {
      name: 'Organic Olive Oil',
      slug: 'organic-olive-oil',
      categoryId: groceries._id,
      brand: 'NaturePure',
      description: 'Cold-pressed olive oil.',
      images: ['https://cdn.example.com/products/olive-oil.png'],
      variants: [
        {
          variantId: 'olive-500ml',
          size: '500ml',
          color: 'Green',
          colorHex: '#2d6a4f',
          price: 1800,
          stock: 45,
          sku: 'OO-500',
        },
        {
          variantId: 'olive-1l',
          size: '1L',
          color: 'Green',
          colorHex: '#2d6a4f',
          price: 3200,
          stock: 30,
          sku: 'OO-1L',
        },
      ],
      basePrice: 1800,
      comparePrice: 2200,
      discount: computeProductDiscount(1800, 2200),
      unit: '500ml',
      stock: 75,
      tags: ['oil', 'healthy', 'kitchen'],
      badge: 'Popular',
      isActive: true,
      averageRating: 0,
      reviewCount: 0,
      soldCount: 12,
    }
  );

  const chips = await upsertOne(
    Product,
    { slug: 'spicy-potato-chips' },
    {
      name: 'Spicy Potato Chips',
      slug: 'spicy-potato-chips',
      categoryId: snacks._id,
      brand: 'SnackTime',
      description: 'Crunchy spicy chips.',
      images: ['https://cdn.example.com/products/chips.png'],
      variants: [
        {
          variantId: 'chips-50g',
          size: '50g',
          color: 'Red',
          colorHex: '#c1121f',
          price: 120,
          stock: 200,
          sku: 'CH-50',
        },
        {
          variantId: 'chips-100g',
          size: '100g',
          color: 'Red',
          colorHex: '#c1121f',
          price: 220,
          stock: 160,
          sku: 'CH-100',
        },
      ],
      basePrice: 120,
      comparePrice: 150,
      discount: computeProductDiscount(120, 150),
      unit: '50g',
      stock: 360,
      tags: ['snack', 'chips', 'spicy'],
      badge: 'Sale',
      isActive: true,
      averageRating: 0,
      reviewCount: 0,
      soldCount: 40,
    }
  );

  await Category.updateOne({ _id: groceries._id }, { productCount: 1 });
  await Category.updateOne({ _id: snacks._id }, { productCount: 1 });

  const homeAddress = await upsertOne(
    Address,
    { userId: customer._id, line1: 'House 12, Street 9' },
    {
      userId: customer._id,
      label: 'Home',
      fullName: 'Seed Customer',
      phone: '03000000002',
      line1: 'House 12, Street 9',
      line2: 'Near Main Market',
      city: 'Lahore',
      province: 'Punjab',
      postalCode: '54000',
      country: 'PK',
      isDefault: true,
    }
  );

  await upsertOne(
    Address,
    { userId: customer._id, line1: 'Office 4th Floor, Block A' },
    {
      userId: customer._id,
      label: 'Work',
      fullName: 'Seed Customer',
      phone: '03000000002',
      line1: 'Office 4th Floor, Block A',
      line2: 'Business District',
      city: 'Lahore',
      province: 'Punjab',
      postalCode: '54000',
      country: 'PK',
      isDefault: false,
    }
  );

  await User.updateOne(
    { _id: customer._id },
    { defaultAddressId: homeAddress._id }
  );

  await upsertOne(
    Cart,
    { userId: customer._id },
    {
      userId: customer._id,
      couponCode: 'SAVE10',
      items: [
        {
          productId: oliveOil._id,
          variantId: 'olive-500ml',
          name: oliveOil.name,
          image: oliveOil.images[0],
          price: 1800,
          quantity: 1,
          size: '500ml',
          color: 'Green',
        },
        {
          productId: chips._id,
          variantId: 'chips-100g',
          name: chips.name,
          image: chips.images[0],
          price: 220,
          quantity: 2,
          size: '100g',
          color: 'Red',
        },
      ],
    }
  );

  await upsertOne(
    Wishlist,
    { userId: customer._id },
    {
      userId: customer._id,
      items: [
        { productId: oliveOil._id, addedAt: new Date() },
        { productId: chips._id, addedAt: new Date() },
      ],
    }
  );

  await upsertOne(
    Coupon,
    { code: 'SAVE10' },
    {
      code: 'SAVE10',
      type: 'percent',
      value: 10,
      minOrderAmount: 500,
      maxDiscount: 500,
      usageLimit: 1000,
      usagePerUser: 3,
      usedCount: 1,
      applicableCategories: [],
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90),
      isActive: true,
    }
  );

  await upsertOne(
    Coupon,
    { code: 'FREESHIP' },
    {
      code: 'FREESHIP',
      type: 'free_shipping',
      value: 0,
      minOrderAmount: 1000,
      maxDiscount: null,
      usageLimit: null,
      usagePerUser: 2,
      usedCount: 0,
      applicableCategories: [groceries._id],
      expiresAt: null,
      isActive: true,
    }
  );

  const order1 = await upsertOne(
    Order,
    { orderNumber: 'ORD-SEED-0001' },
    {
      orderNumber: 'ORD-SEED-0001',
      userId: customer._id,
      items: [
        {
          productId: oliveOil._id,
          name: oliveOil.name,
          image: oliveOil.images[0],
          price: 1800,
          quantity: 1,
          size: '500ml',
          color: 'Green',
          variantId: 'olive-500ml',
          subtotal: 1800,
        },
        {
          productId: chips._id,
          name: chips.name,
          image: chips.images[0],
          price: 220,
          quantity: 2,
          size: '100g',
          color: 'Red',
          variantId: 'chips-100g',
          subtotal: 440,
        },
      ],
      shippingAddress: {
        label: 'Home',
        fullName: 'Seed Customer',
        phone: '03000000002',
        line1: 'House 12, Street 9',
        line2: 'Near Main Market',
        city: 'Lahore',
        province: 'Punjab',
        postalCode: '54000',
        country: 'PK',
      },
      paymentMethod: 'COD',
      paymentStatus: 'pending',
      orderStatus: 'placed',
      deliverySlot: 'Tomorrow Morning',
      subtotal: 2240,
      discount: 224,
      deliveryFee: 120,
      tax: 0,
      total: 2136,
      couponCode: 'SAVE10',
      notes: 'Please call on arrival.',
      statusHistory: [
        { status: 'placed', timestamp: new Date(), note: 'Seed order placed' },
      ],
    }
  );

  const order2 = await upsertOne(
    Order,
    { orderNumber: 'ORD-SEED-0002' },
    {
      orderNumber: 'ORD-SEED-0002',
      userId: customer._id,
      items: [
        {
          productId: chips._id,
          name: chips.name,
          image: chips.images[0],
          price: 120,
          quantity: 3,
          size: '50g',
          color: 'Red',
          variantId: 'chips-50g',
          subtotal: 360,
        },
      ],
      shippingAddress: {
        label: 'Work',
        fullName: 'Seed Customer',
        phone: '03000000002',
        line1: 'Office 4th Floor, Block A',
        line2: 'Business District',
        city: 'Lahore',
        province: 'Punjab',
        postalCode: '54000',
        country: 'PK',
      },
      paymentMethod: 'card',
      paymentStatus: 'paid',
      orderStatus: 'delivered',
      deliverySlot: 'Today 2-4pm',
      subtotal: 360,
      discount: 0,
      deliveryFee: 0,
      tax: 0,
      total: 360,
      couponCode: '',
      notes: 'Reception pickup.',
      statusHistory: [
        { status: 'placed', timestamp: new Date(), note: 'Seed order placed' },
        { status: 'delivered', timestamp: new Date(), note: 'Delivered' },
      ],
    }
  );

  await upsertOne(
    Payment,
    { orderId: order1._id },
    {
      orderId: order1._id,
      userId: customer._id,
      method: 'COD',
      amount: order1.total,
      currency: 'PKR',
      status: 'pending',
      gatewayRef: '',
      gatewayResponse: {},
      paidAt: null,
      refundedAt: null,
    }
  );

  await upsertOne(
    Payment,
    { orderId: order2._id },
    {
      orderId: order2._id,
      userId: customer._id,
      method: 'card',
      amount: order2.total,
      currency: 'PKR',
      status: 'completed',
      gatewayRef: 'TXN-SEED-0002',
      gatewayResponse: { ok: true, provider: 'sandbox' },
      paidAt: new Date(),
      refundedAt: null,
    }
  );

  await upsertOne(
    Review,
    { productId: oliveOil._id, userId: customer._id },
    {
      productId: oliveOil._id,
      userId: customer._id,
      orderId: order2._id,
      rating: 5,
      title: 'Excellent quality',
      body: 'Very fresh and good aroma.',
      images: ['https://cdn.example.com/reviews/olive-review.png'],
      helpfulCount: 3,
      isVerified: true,
      isApproved: true,
    }
  );

  await upsertOne(
    Review,
    { productId: chips._id, userId: admin._id },
    {
      productId: chips._id,
      userId: admin._id,
      orderId: null,
      rating: 4,
      title: 'Tasty snack',
      body: 'Good crunch, slightly spicy.',
      images: [],
      helpfulCount: 1,
      isVerified: false,
      isApproved: true,
    }
  );

  const oliveReviews = await Review.find({
    productId: oliveOil._id,
    isApproved: true,
  });
  const chipsReviews = await Review.find({
    productId: chips._id,
    isApproved: true,
  });

  const oliveAvg =
    oliveReviews.length === 0
      ? 0
      : oliveReviews.reduce((sum, r) => sum + r.rating, 0) / oliveReviews.length;
  const chipsAvg =
    chipsReviews.length === 0
      ? 0
      : chipsReviews.reduce((sum, r) => sum + r.rating, 0) / chipsReviews.length;

  await Product.updateOne(
    { _id: oliveOil._id },
    {
      averageRating: Number(oliveAvg.toFixed(1)),
      reviewCount: oliveReviews.length,
    }
  );

  await Product.updateOne(
    { _id: chips._id },
    {
      averageRating: Number(chipsAvg.toFixed(1)),
      reviewCount: chipsReviews.length,
    }
  );

  await upsertOne(
    Notification,
    { userId: customer._id, title: 'Order update: ORD-SEED-0001' },
    {
      userId: customer._id,
      type: 'order_update',
      title: 'Order update: ORD-SEED-0001',
      body: 'Your order has been placed successfully.',
      link: '/orders/ORD-SEED-0001',
      isRead: false,
    }
  );

  await upsertOne(
    Notification,
    { userId: customer._id, title: 'Promo: SAVE10 still active' },
    {
      userId: customer._id,
      type: 'promo',
      title: 'Promo: SAVE10 still active',
      body: 'Use SAVE10 on your next order.',
      link: '/offers',
      isRead: false,
    }
  );

  const year = new Date().getFullYear();
  await upsertOne(
    Counter,
    { _id: `orderSeq-${year}` },
    { _id: `orderSeq-${year}`, seq: 2 }
  );

  console.log('Seed complete.');
  console.log('Admin:', 'admin@seedstore.com / Admin@123');
  console.log('Customer:', 'customer@seedstore.com / Customer@123');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
