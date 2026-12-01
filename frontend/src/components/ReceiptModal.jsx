// src/components/ReceiptModal.jsx
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getRates } from '../api/rates';
import { TYPE_LABELS } from './LotCard';
import { formatDateTime, formatDuration } from '../utils/receipt';

function Row({ label, children }) {
  return (
    <div className="receipt-row">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  );
}

export default function ReceiptModal({ receipt, onClose }) {
  const isPayment = receipt.kind === 'payment';
  const [rate, setRate] = useState(null);

  useEffect(() => {
    if (isPayment) return undefined;
    let cancelled = false;
    getRates().then((rates) => {
      if (!cancelled) setRate(rates.find((r) => r.vehicleType === receipt.vehicleType) ?? null);
    });
    return () => { cancelled = true; };
  }, [isPayment, receipt.vehicleType]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const typeLabel = TYPE_LABELS[receipt.vehicleType] ?? receipt.vehicleType;

  // rendered straight into <body> so printing can hide the whole app and print only the slip
  return createPortal(
    <div className="receipt-overlay" role="dialog" aria-modal="true"
      aria-label={isPayment ? 'Payment receipt' : 'Entry receipt'}>
      <div className="receipt-sheet">
        <div className="receipt-slip">
          <div className="receipt-title">ParkingEase</div>
          <div className="receipt-sub">{isPayment ? 'Parking payment receipt' : 'Parking entry receipt'}</div>
          {receipt.isReprint && <div className="receipt-dup">DUPLICATE COPY</div>}
          <hr />
          <Row label="Ticket no.">{receipt.ticketNo}</Row>
          <Row label="Lot">{receipt.lotName}{receipt.lotArea ? `, ${receipt.lotArea}` : ''}</Row>
          <Row label="Vehicle">{receipt.vehicleNumber}</Row>
          <Row label="Type">{typeLabel}</Row>
          <Row label="Slot">{receipt.slotNumber}</Row>
          <Row label="Entry">{formatDateTime(receipt.checkInTime)}</Row>

          {isPayment ? (
            <>
              <Row label="Exit">{formatDateTime(receipt.checkOutTime)}</Row>
              <Row label="Duration">{formatDuration(receipt.durationMinutes)}</Row>
              <Row label="Paid via">{receipt.paymentMethod === 'qr' ? 'QR' : 'Cash'}</Row>
              <Row label="Collected by">{receipt.staffName || '-'}</Row>
              <hr />
              <div className="receipt-paid">PAID ₹{receipt.fare}</div>
              <div className="receipt-foot">Thank you. Drive safe.</div>
            </>
          ) : (
            <>
              {receipt.ownerName && <Row label="Name">{receipt.ownerName}</Row>}
              {receipt.phoneMasked && <Row label="Phone">{receipt.phoneMasked}</Row>}
              <Row label="Slot type">{receipt.source === 'booking' ? 'Pre-booked' : 'Assigned at gate'}</Row>
              <Row label="Checked in by">{receipt.staffName || '-'}</Row>
              <hr />
              {rate && (
                <div className="receipt-note">
                  <strong>Tariff ({typeLabel})</strong><br />
                  First hour: ₹{rate.firstHourRate}<br />
                  Each extra hour: ₹{rate.additionalHourRate}<br />
                  A part of an hour is charged as a full hour.
                </div>
              )}
              <div className="receipt-foot">
                Keep this slip and give your vehicle number at exit. The fare is calculated when you leave. This slip is not proof of payment.
              </div>
            </>
          )}
        </div>

        <div className="receipt-actions">
          <button className="btn-primary" onClick={() => window.print()}>Print receipt</button>
          <button className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}