import { useCallback, useEffect, useState } from 'react';
import { formatPKR } from '../../../../shared/lib/format/format';
import { api } from '../../../../shared/api/api';
import AddAddressModal from '../../components/AddAddressModal/AddAddressModal';
import { previewDiscount, totalsWithCoupon } from '../../lib/couponPreview';

function maskWalletPhone(v) {
  const t = String(v || '').replace(/\s/g, '');
  if (!t) return '';
  return t.length <= 4 ? '••••' : `•••• ${t.slice(-4)}`;
}

function maskCardNumber(v) {
  const digits = String(v || '').replace(/\D/g, '');
  if (!digits) return '';
  return `•••• •••• •••• ${digits.slice(-4)}`;
}

function paymentMethodLabel(pm) {
  switch (pm) {
    case 'cod':
      return 'Cash on delivery';
    case 'easypaisa':
      return 'EasyPaisa';
    case 'jazzcash':
      return 'JazzCash';
    case 'card':
      return 'Credit / debit card';
    default:
      return pm;
  }
}

function addressIdStr(id) {
  if (id == null) return '';
  return typeof id === 'string' ? id : String(id);
}

export default function CheckoutPage({
  catalogProducts = [],
  cart,
  subtotal,
  deliveryFee,
  token,
  onSetQty,
  onRemove,
  onCheckout,
  onNotifyError,
}) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    addressLabel: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    province: '',
    postalCode: '',
    paymentMethod: 'cod',
    couponCode: '',
    deliverySlot: '',
    notes: '',
    paymentWalletNumber: '',
    paymentCardNumber: '',
    paymentCardExpiry: '',
    paymentCardCvc: '',
    paymentCardName: '',
    guestEmail: '',
  });

  const [guestCheckoutToken, setGuestCheckoutToken] = useState('');
  const [guestContactError, setGuestContactError] = useState('');
  const [guestOtpCode, setGuestOtpCode] = useState('');
  const [guestSendingOtp, setGuestSendingOtp] = useState(false);
  const [guestVerifyingOtp, setGuestVerifyingOtp] = useState(false);
  const [guestOtpHint, setGuestOtpHint] = useState('');

  const [appliedCouponMeta, setAppliedCouponMeta] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponApplyError, setCouponApplyError] = useState('');
  const [couponApplying, setCouponApplying] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const syncShippingFromAddress = useCallback((addr) => {
    if (!addr) return;
    setSelectedAddressId(addressIdStr(addr._id));
    setFormData((prev) => ({
      ...prev,
      addressLabel: addr.label || 'Home',
      fullName: addr.fullName || '',
      phone: addr.phone || '',
      line1: addr.line1 || '',
      line2: addr.line2 || '',
      city: addr.city || '',
      province: addr.province || '',
      postalCode: addr.postalCode || '',
    }));
  }, []);

  useEffect(() => {
    if (!token || step !== 2) return undefined;
    let cancelled = false;

    (async () => {
      setAddressLoading(true);
      try {
        const list = await api.getAddresses(token);
        if (cancelled) return;
        const arr = Array.isArray(list) ? list : [];
        setAddresses(arr);
        if (arr.length) {
          const def = arr.find((a) => a.isDefault) || arr[0];
          syncShippingFromAddress(def);
        } else {
          setSelectedAddressId(null);
          setFormData((prev) => ({
            ...prev,
            fullName: '',
            phone: '',
            line1: '',
            line2: '',
            city: '',
            province: '',
            postalCode: '',
            addressLabel: 'Home',
          }));
        }
      } catch (err) {
        if (!cancelled) onNotifyError?.(err.message);
      } finally {
        if (!cancelled) setAddressLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, step, syncShippingFromAddress, onNotifyError]);

  useEffect(() => {
    if (token && step > 4) {
      /* eslint-disable-next-line react-hooks/set-state-in-effect -- clamp step when user logs in mid-flow */
      setStep(4);
    }
  }, [token, step]);

  if (cart.length === 0) {
    return (
      <div style={{ maxWidth: '700px', margin: '0 auto', textAlign: 'center', padding: '80px 20px' }}>
        <h2 style={{ color: '#1a2e22', fontSize: '28px', marginBottom: '12px' }}>Shopping cart</h2>
        <p style={{ color: '#5a7a65', fontSize: '16px' }}>Your cart is empty.</p>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const nextStep = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStep((s) => s + 1);
  };
  const prevStep = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStep((s) => {
      if (token) return Math.max(1, s - 1);
      if (s === 5) return 4;
      return Math.max(1, s - 1);
    });
  };

  function handleGuestEmailChange(e) {
    const value = e.target.value;
    setGuestCheckoutToken('');
    setGuestOtpCode('');
    setGuestContactError('');
    setGuestOtpHint('');
    setFormData((prev) => ({ ...prev, guestEmail: value }));
  }

  async function handleGuestSendOtp() {
    const raw = (formData.guestEmail || '').trim();
    setGuestContactError('');
    if (!raw) {
      setGuestContactError('Enter your email address');
      return;
    }
    setGuestSendingOtp(true);
    try {
      await api.checkoutGuestSendOtp({ email: raw });
      setGuestOtpHint(`We sent a code to ${raw}`);
    } catch (err) {
      setGuestContactError(err.message || 'Could not send code');
    } finally {
      setGuestSendingOtp(false);
    }
  }

  async function handleGuestVerifyOtp() {
    const rawEmail = (formData.guestEmail || '').trim();
    const code = (guestOtpCode || '').trim();
    setGuestContactError('');
    if (!rawEmail) {
      setGuestContactError('Enter your email address');
      return;
    }
    if (!code || code.length < 4) {
      setGuestContactError('Enter the code from your email');
      return;
    }
    setGuestVerifyingOtp(true);
    try {
      const res = await api.checkoutGuestVerifyOtp({ email: rawEmail, code });
      setGuestCheckoutToken(res.guestCheckoutToken);
    } catch (err) {
      setGuestContactError(err.message || 'Verification failed');
    } finally {
      setGuestVerifyingOtp(false);
    }
  }

  const guestShippingValid =
    formData.fullName && formData.phone && formData.line1 && formData.city && formData.province;

  const loggedInShippingValid =
    !addressLoading && addresses.length > 0 && selectedAddressId != null;

  const canContinueFromDetails = token ? loggedInShippingValid : guestShippingValid;

  async function refreshAddressesAfterMutation() {
    const list = await api.getAddresses(token);
    const arr = Array.isArray(list) ? list : [];
    setAddresses(arr);
    return arr;
  }

  async function handleDeleteAddress(e, id) {
    e.stopPropagation();
    if (!window.confirm('Remove this address from your account?')) return;
    const idS = addressIdStr(id);
    try {
      await api.deleteAddress(token, idS);
      const arr = await refreshAddressesAfterMutation();
      if (!arr.length) {
        setSelectedAddressId(null);
        setFormData((prev) => ({
          ...prev,
          fullName: '',
          phone: '',
          line1: '',
          line2: '',
          city: '',
          province: '',
          postalCode: '',
          addressLabel: 'Home',
        }));
      } else if (idS === selectedAddressId) {
        syncShippingFromAddress(arr[0]);
      } else {
        const still = arr.find((a) => addressIdStr(a._id) === selectedAddressId);
        if (!still) syncShippingFromAddress(arr[0]);
      }
    } catch (err) {
      onNotifyError?.(err.message);
    }
  }

  function handleSavedNewAddress(doc) {
    (async () => {
      const arr = await refreshAddressesAfterMutation();
      const match = arr.find((a) => addressIdStr(a._id) === addressIdStr(doc._id));
      syncShippingFromAddress(match || doc);
    })();
  }

  const cartLines = cart.map((i) => ({
    productId: i.productId,
    price: i.price,
    quantity: i.quantity,
  }));

  let couponStaleNote = '';
  let effectiveCouponPreview;
  if (!appliedCouponMeta) {
    effectiveCouponPreview = { ok: true, discountAmount: 0, deliveryFee: Number(deliveryFee) || 0 };
  } else {
    const raw = previewDiscount(appliedCouponMeta, subtotal, deliveryFee, cartLines, catalogProducts);
    if (raw.ok) {
      effectiveCouponPreview = raw;
    } else {
      couponStaleNote =
        raw.reason === 'no_matching_items'
          ? 'Your cart changed; this coupon no longer applies to these items.'
          : 'Unable to preview this coupon for your cart.';
      effectiveCouponPreview = {
        ok: true,
        discountAmount: 0,
        deliveryFee: Number(deliveryFee) || 0,
      };
    }
  }
  const payable = totalsWithCoupon(subtotal, deliveryFee, 0, effectiveCouponPreview);

  async function handleApplyCoupon() {
    const raw = couponInput.trim().toUpperCase();
    if (!raw) {
      setCouponApplyError('Enter a coupon code');
      return;
    }
    setCouponApplying(true);
    setCouponApplyError('');
    try {
      const res = await api.validateCoupon(raw, subtotal);
      if (!res?.valid) {
        if (res?.reason === 'below_minimum')
          setCouponApplyError(
            `Order total must be at least ${formatPKR(res.minOrderAmount)} for this coupon.`
          );
        else setCouponApplyError('Invalid or inactive coupon.');
        return;
      }
      const lines = cart.map((i) => ({
        productId: i.productId,
        price: i.price,
        quantity: i.quantity,
      }));
      const prv = previewDiscount(res, subtotal, deliveryFee, lines, catalogProducts);
      if (!prv.ok) {
        setCouponApplyError("This coupon doesn't apply to the items in your cart.");
        return;
      }
      setAppliedCouponMeta(res);
      setFormData((prev) => ({ ...prev, couponCode: res.code }));
      setCouponInput('');
    } catch (err) {
      setCouponApplyError(err.message || 'Could not validate coupon');
    } finally {
      setCouponApplying(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCouponMeta(null);
    setCouponApplyError('');
    setFormData((prev) => ({ ...prev, couponCode: '' }));
  }

  const renderStepper = () => {
    const contactIcon = (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
      </svg>
    );
    const steps = token
      ? [
          { id: 1, label: 'Order', icon: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg> },
          { id: 2, label: 'Details', icon: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg> },
          { id: 3, label: 'Payment', icon: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg> },
          { id: 4, label: 'Verify', icon: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg> },
        ]
      : [
          { id: 1, label: 'Order', icon: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg> },
          { id: 2, label: 'Details', icon: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg> },
          { id: 3, label: 'Payment', icon: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg> },
          { id: 4, label: 'Contact', icon: contactIcon },
          { id: 5, label: 'Verify', icon: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg> },
        ];

    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 auto 48px', maxWidth: '520px' }}>
        {steps.map((s, idx) => {
          const isActive = step >= s.id;
          const isCurrent = step === s.id;
          return (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '60px' }}>
                <div style={{
                  width: '44px', height: '44px', borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: isActive ? '#2d6a4f' : '#edf4ef',
                  color: isActive ? '#fff' : '#7b9284',
                  transition: 'all 0.3s'
                }}>
                  {s.icon}
                </div>
                <span style={{ fontSize: '13px', color: isCurrent ? '#1a2e22' : '#7b9284', fontWeight: isCurrent ? '600' : '400' }}>{s.label}</span>
              </div>
              {idx < steps.length - 1 && (
                <div style={{
                  flex: 1, height: '2px', background: step > s.id ? '#2d6a4f' : '#edf4ef',
                  margin: '0 8px', alignSelf: 'flex-start', marginTop: '21px',
                  transition: 'background 0.3s'
                }} />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '20px 0 60px' }}>
      {renderStepper()}

      {step === 1 && (
        <div className="checkout-step">
          <h2 style={{ fontSize: '26px', margin: '0 0 8px', color: '#1a2e22' }}>Confirm Your Order</h2>
          <p style={{ color: '#5a7a65', margin: '0 0 28px', fontSize: '15px' }}>Review your items before proceeding</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '28px' }}>
            {cart.map((item) => (
              <div key={`${item.productId}:${item.variantId}`} style={{
                border: '1px solid #edf4ef', borderRadius: '12px', padding: '16px',
                display: 'flex', gap: '16px', alignItems: 'center', background: '#fff'
              }}>
                {item.image ? (
                  <img src={item.image} alt={item.name} style={{ width: '84px', height: '84px', borderRadius: '10px', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '84px', height: '84px', borderRadius: '10px', background: '#f7faf8' }} />
                )}

                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 6px', fontSize: '16px', color: '#1a2e22', fontWeight: '600' }}>{item.name}</h4>
                  {(item.size || item.color) && (
                    <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#5a7a65' }}>
                      Variant: {item.size} {item.color}
                    </p>
                  )}

                  <div className="qty-box" style={{ display: 'inline-flex' }}>
                    <button type="button" onClick={() => onSetQty(item, item.quantity - 1)} style={{ background: 'transparent', color: '#1a2e22', borderRight: '1px solid #edf4ef', padding: '6px 12px' }}>-</button>
                    <span style={{ minWidth: '40px', textAlign: 'center', padding: '6px 0' }}>{item.quantity}</span>
                    <button type="button" onClick={() => onSetQty(item, item.quantity + 1)} style={{ background: 'transparent', color: '#1a2e22', borderLeft: '1px solid #edf4ef', padding: '6px 12px' }}>+</button>
                  </div>
                </div>

                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between', height: '84px' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '17px', color: '#1a2e22' }}>{formatPKR(item.price)}</div>
                  <button type="button" onClick={() => onRemove(item)} style={{ background: 'none', color: '#c1121f', padding: '0', fontSize: '13px', textDecoration: 'underline' }}>Remove</button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ border: '1px solid #edf4ef', borderRadius: '12px', padding: '24px', background: '#fff', marginBottom: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px', color: '#1a2e22' }}>
              <span>Subtotal</span>
              <span style={{ fontWeight: '500' }}>{formatPKR(subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', color: '#1a2e22' }}>
              <span>Delivery Fee</span>
              <span style={{ fontWeight: '500' }}>{formatPKR(deliveryFee)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '20px', borderTop: '1px solid #edf4ef', fontWeight: 'bold', fontSize: '20px', color: '#1a2e22' }}>
              <span>Total</span>
              <span>{formatPKR(subtotal + deliveryFee)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={nextStep}
            style={{ width: '100%', padding: '18px', fontSize: '16px', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', borderRadius: '12px' }}
          >
            Continue to Details
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="checkout-step summary" >
          <h2 style={{ fontSize: '26px', margin: '0 0 8px', color: '#1a2e22' }}>Shipping Details</h2>
          <p style={{ color: '#5a7a65', margin: '0 0 28px', fontSize: '15px' }}>Where should we send your order?</p>

          {token ? (
            <>
              {addressLoading ? (
                <p className="address-loading">Loading your saved addresses…</p>
              ) : null}
              <div className="address-bar-wrap">
                <div className="address-bar">
                  {addresses.map((addr) => {
                    const idS = addressIdStr(addr._id);
                    const selected = selectedAddressId === idS;
                    return (
                      <div
                        key={idS}
                        className={selected ? 'address-tile selected' : 'address-tile'}
                        onClick={() => syncShippingFromAddress(addr)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            syncShippingFromAddress(addr);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="address-tile-head">
                          <span className="address-tile-label">{addr.label}</span>
                          {addr.isDefault ? <span className="address-tile-default">Default</span> : null}
                          <button
                            type="button"
                            className="address-tile-delete"
                            aria-label="Delete address"
                            onClick={(e) => handleDeleteAddress(e, addr._id)}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 6h18" />
                              <path d="M8 6V4h8v2" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                              <path d="M10 11v6M14 11v6" />
                            </svg>
                          </button>
                        </div>
                        <p className="address-tile-name">{addr.fullName}</p>
                        <p className="address-tile-line">{addr.line1}</p>
                        <p className="address-tile-meta">{addr.city}, {addr.province}</p>
                      </div>
                    );
                  })}
                  <button type="button" className="address-tile add" onClick={() => setAddModalOpen(true)}>
                    <span className="address-add-icon">+</span>
                    <span>Add address</span>
                  </button>
                </div>
              </div>
              {!addressLoading && addresses.length === 0 ? (
                <p className="address-empty-hint">
                  No saved addresses yet. Tap <strong>Add address</strong> to save one to your account.
                </p>
              ) : null}
            </>
          ) : (
            <div style={{ display: 'grid', gap: '20px', marginBottom: '32px' }}>
              <div>
                <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block' }}>Full Name</label>
                <input name="fullName" placeholder="John Doe" value={formData.fullName} onChange={handleChange} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block' }}>Phone Number</label>
                <input name="phone" placeholder="+92 300 1234567" value={formData.phone} onChange={handleChange} />
              </div>
              <div>
                <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block' }}>Street Address</label>
                <input name="line1" placeholder="House 123, Street 4" value={formData.line1} onChange={handleChange} />
              </div>
              <div>
                <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block' }}>Apartment / suite (optional)</label>
                <input name="line2" placeholder="Optional" value={formData.line2} onChange={handleChange} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block' }}>City</label>
                  <input name="city" placeholder="Lahore" value={formData.city} onChange={handleChange} />
                </div>
                <div>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block' }}>Province</label>
                  <input name="province" placeholder="Punjab" value={formData.province} onChange={handleChange} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block' }}>Postal Code</label>
                <input name="postalCode" placeholder="54000" value={formData.postalCode} onChange={handleChange} />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '16px' }}>
            <button type="button" onClick={prevStep} style={{ background: '#edf4ef', color: '#1a2e22', padding: '18px 28px', fontWeight: '600', borderRadius: '12px' }}>Back</button>
            <button
              type="button"
              onClick={nextStep}
              disabled={!canContinueFromDetails}
              style={{ flex: 1, padding: '18px', fontSize: '16px', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', borderRadius: '12px' }}
            >
              Continue to Payment
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="checkout-step summary" style={{ padding: '0' }}>
          <h2 style={{ fontSize: '26px', margin: '0 0 8px', color: '#1a2e22' }}>Payment</h2>
          <p style={{ color: '#5a7a65', margin: '0 0 24px', fontSize: '15px' }}>
            Choose how you would like to pay
          </p>

          <div className="payment-method-bar" role="listbox" aria-label="Payment methods">
            {[
              {
                id: 'easypaisa',
                title: 'EasyPaisa',
                sub: 'Wallet',
                icon: (
                  <svg className="payment-icon easypaisa" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                    <rect x="4" y="8" width="32" height="24" rx="4" fill="currentColor" opacity="0.12" />
                    <text x="12" y="25" fontSize="10" fontWeight="700" fill="currentColor">
                      EP
                    </text>
                  </svg>
                ),
              },
              {
                id: 'jazzcash',
                title: 'JazzCash',
                sub: 'Wallet',
                icon: (
                  <svg className="payment-icon jazzcash" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                    <rect x="4" y="8" width="32" height="24" rx="4" fill="currentColor" opacity="0.12" />
                    <path d="M10 24h20M16 16l4 8 4-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                ),
              },
              {
                id: 'cod',
                title: 'COD',
                sub: 'Cash on delivery',
                icon: (
                  <svg className="payment-icon cod" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                    <circle cx="20" cy="20" r="12" fill="currentColor" opacity="0.14" />
                    <text x="13" y="25" fontSize="12" fontWeight="700" fill="currentColor">
                      Rs
                    </text>
                  </svg>
                ),
              },
              {
                id: 'card',
                title: 'Card',
                sub: 'Debit / credit',
                icon: (
                  <svg className="payment-icon card" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                    <rect x="5" y="10" width="30" height="20" rx="3" fill="currentColor" opacity="0.14" />
                    <rect x="5" y="16" width="30" height="4" fill="currentColor" opacity="0.35" />
                  </svg>
                ),
              },
            ].map((opt) => {
              const sel = formData.paymentMethod === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={sel}
                  className={sel ? 'payment-method-tile selected' : 'payment-method-tile'}
                  onClick={() => setFormData((prev) => ({ ...prev, paymentMethod: opt.id }))}
                >
                  <div className="payment-method-tile-icon">{opt.icon}</div>
                  <div className="payment-method-tile-text">
                    <strong>{opt.title}</strong>
                    <span>{opt.sub}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {(formData.paymentMethod === 'easypaisa' || formData.paymentMethod === 'jazzcash') && (
            <div className="payment-extra-fields">
              <label className="payment-extra-label" htmlFor="payment-wallet">
                {formData.paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} account number
              </label>
              <input
                id="payment-wallet"
                type="tel"
                name="paymentWalletNumber"
                className="payment-extra-input"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="03XXXXXXXXX"
                value={formData.paymentWalletNumber}
                onChange={handleChange}
              />
              <p className="payment-extra-hint">Demo wallet field — placeholders only until a gateway is connected.</p>
            </div>
          )}

          {formData.paymentMethod === 'card' && (
            <div className="payment-extra-fields">
              <label className="payment-extra-label" htmlFor="payment-card-num">
                Card details
              </label>
              <input
                id="payment-card-num"
                type="text"
                name="paymentCardNumber"
                className="payment-extra-input"
                inputMode="numeric"
                placeholder="4929 4829 0821 8921"
                value={formData.paymentCardNumber}
                onChange={handleChange}
                autoComplete="cc-number"
              />
              <div className="payment-card-row">
                <input
                  type="text"
                  name="paymentCardExpiry"
                  className="payment-extra-input"
                  placeholder="MM / YY"
                  value={formData.paymentCardExpiry}
                  onChange={handleChange}
                  autoComplete="cc-exp"
                />
                <input
                  type="text"
                  name="paymentCardCvc"
                  className="payment-extra-input"
                  placeholder="CVC • 123"
                  value={formData.paymentCardCvc}
                  onChange={handleChange}
                  autoComplete="cc-csc"
                />
              </div>
              <input
                type="text"
                name="paymentCardName"
                className="payment-extra-input payment-extra-mt"
                placeholder="Name on card • AYESHA KHAN"
                value={formData.paymentCardName}
                onChange={handleChange}
                autoComplete="cc-name"
              />
              <p className="payment-extra-hint">
                Demo card fields (sample placeholders) — avoid real PAN/CVC until PCI-ready checkout.
              </p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '16px', marginTop: '28px' }}>
            <button type="button" onClick={prevStep} style={{ background: '#edf4ef', color: '#1a2e22', padding: '18px 28px', fontWeight: '600', borderRadius: '12px' }}>Back</button>
            <button
              type="button"
              onClick={nextStep}
              style={{ flex: 1, padding: '18px', fontSize: '16px', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', borderRadius: '12px' }}
            >
              {token ? 'Continue to Verify' : 'Continue to contact'}
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
          </div>
        </div>
      )}

      {!token && step === 4 && (
        <div className="checkout-step summary">
          <h2 style={{ fontSize: '26px', margin: '0 0 8px', color: '#1a2e22' }}>Contact</h2>
          <p style={{ color: '#5a7a65', margin: '0 0 8px', fontSize: '15px', lineHeight: 1.5 }}>
            Confirm your email so we can send order updates. We’ll send you a one-time code.
          </p>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block', marginBottom: '8px' }} htmlFor="checkout-guest-email">
              Email
            </label>
            <input
              id="checkout-guest-email"
              type="email"
              name="guestEmail"
              autoComplete="email"
              placeholder="you@example.com"
              value={formData.guestEmail}
              onChange={handleGuestEmailChange}
              style={{ width: '100%' }}
              disabled={!!guestCheckoutToken}
            />
            {guestCheckoutToken ? (
              <p style={{ margin: '12px 0 0', fontSize: '14px', color: '#2d6a4f' }}>
                Verified: <strong>{(formData.guestEmail || '').trim()}</strong>
              </p>
            ) : null}
          </div>

          {!guestCheckoutToken ? (
            <>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                <button
                  type="button"
                  style={{ padding: '14px 20px', fontWeight: '600', borderRadius: '12px', background: '#2d6a4f', color: '#fff' }}
                  disabled={guestSendingOtp || !(formData.guestEmail || '').trim()}
                  onClick={() => handleGuestSendOtp()}
                >
                  {guestSendingOtp ? 'Sending…' : guestOtpHint ? 'Resend code' : 'Send verification code'}
                </button>
              </div>
              {guestOtpHint ? <p style={{ fontSize: '13px', color: '#5a7a65', margin: '0 0 14px' }}>{guestOtpHint}</p> : null}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ fontSize: '14px', fontWeight: '600', color: '#1a2e22', display: 'block', marginBottom: '8px' }} htmlFor="checkout-guest-otp">
                  Verification code
                </label>
                <input
                  id="checkout-guest-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter 6-digit code"
                  value={guestOtpCode}
                  onChange={(e) => setGuestOtpCode(e.target.value)}
                  style={{ width: '100%', maxWidth: '240px', letterSpacing: '0.12em' }}
                />
              </div>
              <button
                type="button"
                style={{ padding: '14px 20px', fontWeight: '600', borderRadius: '12px', background: '#1a2e22', color: '#fff', marginBottom: '20px' }}
                disabled={guestVerifyingOtp || !(guestOtpCode || '').trim()}
                onClick={() => handleGuestVerifyOtp()}
              >
                {guestVerifyingOtp ? 'Verifying…' : 'Verify email'}
              </button>
              {guestContactError ? (
                <p style={{ fontSize: '14px', color: '#c1121f', margin: '0 0 16px' }}>{guestContactError}</p>
              ) : null}
            </>
          ) : null}

          <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
            <button type="button" onClick={prevStep} style={{ background: '#edf4ef', color: '#1a2e22', padding: '18px 28px', fontWeight: '600', borderRadius: '12px' }}>Back</button>
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setStep(5);
              }}
              disabled={!guestCheckoutToken}
              style={{
                flex: 1,
                padding: '18px',
                fontSize: '16px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                borderRadius: '12px',
                opacity: guestCheckoutToken ? 1 : 0.5,
              }}
            >
              Continue to confirmation
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
          </div>
        </div>
      )}

      {((token && step === 4) || (!token && step === 5)) && (
        <div className="checkout-step">
          <h2 style={{ fontSize: '26px', margin: '0 0 8px', color: '#1a2e22' }}>Verify & Place Order</h2>
          <p style={{ color: '#5a7a65', margin: '0 0 28px', fontSize: '15px' }}>Double check your details before placing the order</p>


          {!token && formData.guestEmail.trim() ? (
            <div style={{ border: '1px solid #edf4ef', borderRadius: '12px', padding: '20px', background: '#fff', marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 8px', fontSize: '16px', color: '#1a2e22' }}>Contact email</h3>
              <p style={{ margin: '0', color: '#5a7a65', fontSize: '15px' }}>{formData.guestEmail.trim()}</p>
            </div>
          ) : null}

          <div style={{ border: '1px solid #edf4ef', borderRadius: '12px', padding: '24px', background: '#fff', marginBottom: '20px' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '16px', color: '#1a2e22' }}>Shipping To</h3>
            <p style={{ margin: '0 0 6px', color: '#5a7a65', fontSize: '13px' }}>{formData.addressLabel}</p>
            <p style={{ margin: '0 0 6px', color: '#1a2e22' }}>
              <strong>{formData.fullName}</strong> <span style={{ color: '#5a7a65' }}>({formData.phone})</span>
            </p>
            <p style={{ margin: '0', color: '#5a7a65' }}>
              {[formData.line1, formData.line2].filter(Boolean).join(', ')}, {formData.city}, {formData.province} {formData.postalCode}
            </p>
          </div>

          <div style={{ border: '1px solid #edf4ef', borderRadius: '12px', padding: '24px', background: '#fff', marginBottom: '20px' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '16px', color: '#1a2e22' }}>Payment</h3>
            <p style={{ margin: '0', fontSize: '13px', color: '#7b9284' }}>Method</p>
            <p style={{ margin: '6px 0 0', color: '#1a2e22', fontWeight: '600', fontSize: '17px' }}>
              {paymentMethodLabel(formData.paymentMethod)}
            </p>

            {(formData.paymentMethod === 'easypaisa' || formData.paymentMethod === 'jazzcash') && (
              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #edf4ef' }}>
                <p style={{ margin: '0 0 4px', fontSize: '13px', color: '#7b9284' }}>Wallet number</p>
                <p style={{ margin: '0', color: '#1a2e22', fontSize: '15px' }}>
                  {maskWalletPhone(formData.paymentWalletNumber) || '— Sample: 03XXXXXXXXX'}
                </p>
              </div>
            )}

            {formData.paymentMethod === 'card' && (
              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #edf4ef' }}>
                <p style={{ margin: '0 0 4px', fontSize: '13px', color: '#7b9284' }}>Card</p>
                <p style={{ margin: '0 0 8px', color: '#1a2e22', fontSize: '15px', letterSpacing: '0.03em' }}>
                  {maskCardNumber(formData.paymentCardNumber) || '•••• •••• •••• ••••'}
                </p>
                <p style={{ margin: '0', fontSize: '13px', color: '#5a7a65' }}>
                  {[formData.paymentCardExpiry, formData.paymentCardCvc].filter(Boolean).length
                    ? `Expires ${formData.paymentCardExpiry || '—'} · CVC entered`
                    : 'Expiry · MM / YY · CVC · 123 (placeholders)'}
                </p>
                {formData.paymentCardName ? (
                  <p style={{ margin: '8px 0 0', fontSize: '14px', color: '#1a2e22' }}>{formData.paymentCardName}</p>
                ) : (
                  <p style={{ margin: '8px 0 0', fontSize: '13px', color: '#7b9284' }}>Name on card — optional demo</p>
                )}
              </div>
            )}
          </div>

          <div className="verify-coupon-block">
            <h3 className="verify-section-title">Coupon</h3>
            <div className="coupon-apply-row">
              <input
                className="coupon-input"
                placeholder="Enter code"
                value={couponInput}
                disabled={!!appliedCouponMeta}
                onChange={(e) => {
                  setCouponInput(e.target.value.toUpperCase());
                  setCouponApplyError('');
                }}
                aria-label="Coupon code"
              />
              {appliedCouponMeta ? (
                <button type="button" className="btn-secondary" onClick={handleRemoveCoupon}>
                  Remove
                </button>
              ) : (
                <button type="button" disabled={couponApplying} onClick={() => handleApplyCoupon()}>
                  {couponApplying ? 'Checking…' : 'Apply'}
                </button>
              )}
            </div>
            {couponApplyError ? <p className="coupon-feedback error">{couponApplyError}</p> : null}
            {appliedCouponMeta && !couponApplyError ? (
              <p className="coupon-feedback ok">
                Applied <strong>{appliedCouponMeta.code}</strong>
                {appliedCouponMeta.type === 'percent'
                  ? ` · ${appliedCouponMeta.value}% off`
                  : appliedCouponMeta.type === 'fixed'
                    ? ` · ${formatPKR(appliedCouponMeta.value)} off`
                    : ' · Free delivery'}
              </p>
            ) : null}
          </div>

          {couponStaleNote ? <p className="coupon-stale-banner">{couponStaleNote}</p> : null}

          <div style={{ border: '1px solid #edf4ef', borderRadius: '12px', padding: '24px', background: '#fff', marginBottom: '36px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px', color: '#1a2e22' }}>
              <span>Subtotal ({cart.reduce((a, b) => a + b.quantity, 0)} items)</span>
              <span style={{ fontWeight: '500' }}>{formatPKR(subtotal)}</span>
            </div>
            {payable.discountAmount > 0 ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px', color: '#2d6a4f' }}>
                <span>Coupon discount</span>
                <span style={{ fontWeight: '600' }}>−{formatPKR(payable.discountAmount)}</span>
              </div>
            ) : null}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', color: '#1a2e22' }}>
              <span>Delivery fee</span>
              <span style={{ fontWeight: '500' }}>
                {payable.deliveryFee <= 0 ? <em style={{ fontStyle: 'normal', color: '#2d6a4f' }}>Free</em> : formatPKR(payable.deliveryFee)}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '20px', borderTop: '1px solid #edf4ef', fontWeight: 'bold', fontSize: '22px', color: '#2d6a4f' }}>
              <span>Amount to pay</span>
              <span>{formatPKR(payable.total)}</span>
            </div>
          </div>


          <div className="verify-notes-block">
            <h3 className="verify-section-title">Order notes</h3>
            <textarea
              name="notes"
              className="verify-notes"
              placeholder="Delivery instructions, gate code, etc. (optional)"
              value={formData.notes}
              onChange={handleChange}
            />
          </div>


          <form
            onSubmit={(e) => onCheckout(e, { guestCheckoutToken })}
            style={{ display: 'flex', gap: '16px' }}
          >
            {Object.entries(formData).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v ?? ''} />
            ))}
            <button type="button" onClick={prevStep} style={{ background: '#edf4ef', color: '#1a2e22', padding: '18px 28px', fontWeight: '600', borderRadius: '12px' }}>Back</button>
            <button
              type="submit"
              disabled={!token && !guestCheckoutToken}
              style={{
                flex: 1,
                padding: '18px',
                fontSize: '16px',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                background: '#2d6a4f',
                borderRadius: '12px',
                opacity: token || guestCheckoutToken ? 1 : 0.5,
              }}
            >
              Place order
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </button>
          </form>
        </div>
      )}

      {token ? (
        <AddAddressModal
          open={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          token={token}
          onSaved={handleSavedNewAddress}
          onError={(msg) => onNotifyError?.(msg)}
        />
      ) : null}
    </div>
  );
}
