export function formatCurrencyEtb(value) {
  const num = Number(value ?? 0);
  return `ETB ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatAddisDateTime(isoString) {
  if (!isoString) return '—';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Addis_Ababa',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isRemovableOrderStatus(status) {
  return status === 'CANCELLED' || status === 'REJECTED';
}

export function buildOrderDisplayNumberMap(orders = []) {
  const activeOrders = orders.filter((order) => !isRemovableOrderStatus(order.status));
  const map = new Map();
  activeOrders.forEach((order, index) => {
    map.set(order.id, activeOrders.length - index);
  });
  return map;
}

export function formatNotificationMessage(notification, activeOrderNumbers, orderStatusById) {
  const raw = String(notification?.message || '');
  if (notification?.referenceType !== 'ORDER' || !notification?.referenceId) {
    return raw;
  }

  const orderNum = activeOrderNumbers?.get(notification.referenceId);
  if (orderNum != null) {
    return raw.replace(/Order\s+#[0-9a-f]+\b/gi, `Order #${orderNum}`);
  }

  if (/Order\s+#[0-9a-f]+\b/i.test(raw)) {
    const status = orderStatusById?.get(notification.referenceId);
    const stripped = raw.replace(/Order\s+#[0-9a-f]+\b/gi, 'Order');
    if (status === 'REJECTED' || /\bREJECTED\b/i.test(raw)) {
      return stripped.replace(/(?:\band\s+awaits|\bis\s+awaiting)\s+your\s+review\.?/i, '(rejected).');
    }
    if (status === 'CANCELLED' || /\bCANCELLED\b/i.test(raw)) {
      return stripped.replace(/(?:\band\s+awaits|\bis\s+awaiting)\s+your\s+review\.?/i, '(cancelled).');
    }
    if (orderStatusById && !orderStatusById.has(notification.referenceId)) {
      return stripped.replace(/(?:\band\s+awaits|\bis\s+awaiting)\s+your\s+review\.?/i, '(removed).');
    }
    return stripped;
  }

  return raw;
}
