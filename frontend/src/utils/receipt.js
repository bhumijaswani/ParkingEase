// src/utils/receipt.js
export const ticketNumber = (id) => String(id ?? '').slice(-8).toUpperCase();

export function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export function formatDuration(minutes) {
  const m = Number(minutes) || 0;
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

const maskPhone = (p) => (p ? `XXXXXX${String(p).slice(-4)}` : '');
const lotOf = (staff) => ({ lotName: staff?.lot?.name ?? '', lotArea: staff?.lot?.area ?? '' });

// right after check-in (response of POST /sessions/check-in)
export function receiptFromCheckIn(data, staff) {
  const s = data.session;
  return {
    kind: 'entry',
    ticketNo: ticketNumber(s._id),
    vehicleNumber: s.vehicleNumber,
    vehicleType: s.vehicleType,
    slotNumber: s.slotNumber,
    source: data.source,
    checkInTime: s.checkInTime,
    ownerName: data.owner?.name ?? '',
    phoneMasked: maskPhone(data.owner?.phoneNumber),
    staffName: staff?.name ?? '',
    ...lotOf(staff),
  };
}

// a row of the "Parked now" list: a duplicate copy
export function receiptFromActiveRow(row, staff) {
  return {
    kind: 'entry',
    isReprint: true,
    ticketNo: ticketNumber(row.id),
    vehicleNumber: row.vehicleNumber,
    vehicleType: row.vehicleType,
    slotNumber: row.slotNumber,
    source: row.source,
    checkInTime: row.checkInTime,
    ownerName: row.ownerName ?? '',
    phoneMasked: '',
    staffName: row.checkedInBy ?? staff?.name ?? '',
    ...lotOf(staff),
  };
}

// right after payment (response of POST /sessions/confirm-payment)
export function receiptFromPayment(data, staff) {
  const s = data.session;
  return {
    kind: 'payment',
    ticketNo: ticketNumber(s._id),
    vehicleNumber: s.vehicleNumber,
    vehicleType: s.vehicleType,
    slotNumber: s.slotNumber,
    checkInTime: s.checkInTime,
    checkOutTime: s.checkOutTime,
    durationMinutes: s.durationMinutes,
    fare: s.fare,
    paymentMethod: s.paymentMethod,
    staffName: staff?.name ?? '',
    ...lotOf(staff),
  };
}