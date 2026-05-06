/** Mirror Backend/src/services/couponService.js computeCouponDiscount logic for UI preview */

function normalizeCategoryIds(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((id) =>
      typeof id === 'object' && id?.toString ? id.toString() : String(id)
    )
    .filter(Boolean);
}

export function previewDiscount(validatedPayload, cartSubtotal, baseDeliveryFee, cartLines, productList) {
  const catIds = normalizeCategoryIds(validatedPayload?.applicableCategories);

  const categoryMap = new Map();
  if (Array.isArray(productList)) {
    for (const p of productList) {
      categoryMap.set(String(p._id), p.categoryId != null ? String(p.categoryId) : null);
    }
  }

  let applicableSubtotal = cartSubtotal;
  if (catIds.length > 0) {
    applicableSubtotal = cartLines.reduce((sum, line) => {
      const cid = categoryMap.get(String(line.productId));
      if (cid && catIds.includes(cid)) return sum + line.price * line.quantity;
      return sum;
    }, 0);
    if (applicableSubtotal <= 0) {
      return {
        ok: false,
        reason: 'no_matching_items',
        discountAmount: 0,
        deliveryFee: Number(baseDeliveryFee) || 0,
      };
    }
  }

  let discountAmount = 0;
  let newDeliveryFee = Number(baseDeliveryFee) || 0;
  const type = validatedPayload.type;
  const val = Number(validatedPayload.value) || 0;

  if (type === 'percent') {
    const base = catIds.length > 0 ? applicableSubtotal : cartSubtotal;
    discountAmount = Math.floor((base * val) / 100);
    if (validatedPayload.maxDiscount != null) {
      discountAmount = Math.min(discountAmount, Number(validatedPayload.maxDiscount));
    }
  } else if (type === 'fixed') {
    const base = catIds.length > 0 ? applicableSubtotal : cartSubtotal;
    discountAmount = Math.min(val, base);
  } else if (type === 'free_shipping') {
    newDeliveryFee = 0;
  }

  return {
    ok: true,
    discountAmount,
    deliveryFee: newDeliveryFee,
  };
}

export function totalsWithCoupon(cartSubtotal, baseDeliveryFee, tax, previewResult) {
  const fee = previewResult.ok ? previewResult.deliveryFee : Number(baseDeliveryFee) || 0;
  const disc = previewResult.ok ? previewResult.discountAmount : 0;
  const total = Math.max(0, cartSubtotal - disc + fee + (Number(tax) || 0));
  return { discountAmount: disc, deliveryFee: fee, total };
}
