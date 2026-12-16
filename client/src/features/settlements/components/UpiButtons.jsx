import { useIsMobile } from '../../../hooks/useMediaQuery.js';

/** Mobile: open UPI app directly. Desktop: show a QR of links.upi (add a QR library when building this). */
export function UpiButtons({ links }) {
  const isMobile = useIsMobile();
  if (!links) return null;
  if (!isMobile) return <p className="muted">Scan QR to pay (TODO: render QR for {links.upi})</p>;
  return (
    <div className="stack">
      <a className="btn btn-primary" href={links.upi}>
        Pay with UPI
      </a>
      <a className="btn btn-ghost" href={links.apps.gpay}>
        Google Pay
      </a>
      <a className="btn btn-ghost" href={links.apps.phonepe}>
        PhonePe
      </a>
      <a className="btn btn-ghost" href={links.apps.paytm}>
        Paytm
      </a>
    </div>
  );
}
