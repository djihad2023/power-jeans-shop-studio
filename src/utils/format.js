export function formatDA(amount) {
  const num = Number(amount) || 0;
  return `${Math.round(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DA`;
}

export function getEffectivePrice(product) {
  if (
    product?.isOnSale &&
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < product.price
  ) {
    return product.salePrice;
  }
  return Number(product?.price) || 0;
}

export function getDiscountPercent(product) {
  if (
    product?.isOnSale &&
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < product.price
  ) {
    return Math.round(((product.price - product.salePrice) / product.price) * 100);
  }
  return 0;
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPhoneForTel(phone) {
  return String(phone || '').replace(/[^\d+]/g, '');
}
