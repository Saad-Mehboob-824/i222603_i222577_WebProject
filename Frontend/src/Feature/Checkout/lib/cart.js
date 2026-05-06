export function getDefaultVariant(product) {
  return product?.variants?.[0] || null;
}

export function normalizeCartItems(items = []) {
  return items.map((x) => ({
    productId: x.productId?._id || x.productId,
    variantId: x.variantId,
    quantity: x.quantity,
    name: x.name,
    image: x.image,
    price: x.price,
    size: x.size || '',
    color: x.color || '',
  }));
}
