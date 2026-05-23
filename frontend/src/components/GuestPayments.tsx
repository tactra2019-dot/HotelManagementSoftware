import React, { useEffect, useMemo, useState } from 'react';
import { CreditCard, Banknote, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { guestPortalService } from '../services/api';
import { formatCurrency } from '../utils/currency';

type PaymentMethod = 'ONLINE_PAYMENT' | 'CARD' | 'CASH' | '';
const VIETCOMBANK_QR_SRC = '/payment/vietcombank-qr.png';
const ONLINE_PAYMENT_INFO = {
  bankName: 'Vietcombank',
  accountName: 'VO TAN TAI',
  accountNumber: '1049854720',
};

const extractApiData = (payload: any) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const digitsOnly = (value: string) => value.replace(/\D/g, '');

const normalizeTransferName = (value?: string) => {
  const normalized = String(value || 'GUEST')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();

  return normalized || 'GUEST';
};

const isValidExpiry = (value: string) => {
  const match = /^(\d{2})\/(\d{2}|\d{4})$/.exec(value.trim());
  if (!match) return false;

  const month = Number(match[1]);
  const rawYear = match[2];
  const year = rawYear.length === 2 ? 2000 + Number(rawYear) : Number(rawYear);
  if (month < 1 || month > 12 || !year) return false;

  const expiryEnd = new Date(year, month, 0, 23, 59, 59, 999);
  return expiryEnd >= new Date();
};

export function GuestPayments() {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('');
  const [cardForm, setCardForm] = useState({
    holderName: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadInvoices = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await guestPortalService.getPaymentDue() as any;
      setInvoices(extractApiData(payload));
    } catch (error: any) {
      console.error('Could not load payment balance', error);
      setErrorMsg(error.message || error.error || 'Could not load payment balance from the database.');
      setInvoices([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const totalDue = invoices.reduce((total, invoice) => total + Number(invoice.Amount || 0), 0);
  const hasUnpaidInvoices = invoices.length > 0 && totalDue > 0;
  const transferNote = useMemo(() => {
    const invoice = invoices[0];
    const referenceId = invoice?.LogID
      ? `INV${invoice.LogID}`
      : invoice?.BookingID
        ? `BOOK${invoice.BookingID}`
        : 'PAYMENT';
    const guestName = normalizeTransferName(invoice?.Booking?.Guest?.FullName);

    return `DUALEO-${referenceId}-${guestName}`;
  }, [invoices]);
  const cardDigits = digitsOnly(cardForm.cardNumber);
  const cardCvv = digitsOnly(cardForm.cvv);

  const cardErrors = useMemo(() => {
    const errors: Record<string, string> = {};
    if (paymentMethod !== 'CARD') return errors;

    if (cardForm.holderName.trim().length < 2) {
      errors.holderName = t('cardHolderRequired');
    }
    if (cardDigits.length < 13 || cardDigits.length > 19) {
      errors.cardNumber = t('enterValidCard');
    }
    if (!isValidExpiry(cardForm.expiry)) {
      errors.expiry = t('validFutureExpiry');
    }
    if (cardCvv.length < 3 || cardCvv.length > 4) {
      errors.cvv = t('enterValidCvv');
    }

    return errors;
  }, [cardCvv, cardDigits, cardForm.expiry, cardForm.holderName, paymentMethod, t]);

  const isCardValid = paymentMethod !== 'CARD' || Object.keys(cardErrors).length === 0;
  const canPay = !isSubmitting && !isLoading && hasUnpaidInvoices && Boolean(paymentMethod) && isCardValid;

  const chooseMethod = (method: PaymentMethod) => {
    setPaymentMethod(method);
    setErrorMsg('');
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!paymentMethod) {
      setErrorMsg(t('selectPaymentMethodError'));
      return;
    }
    if (!hasUnpaidInvoices) {
      setErrorMsg(t('paymentDueEmpty'));
      return;
    }
    if (!isCardValid) {
      setErrorMsg(t('completeCardDetails'));
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      await guestPortalService.payInvoices({
        invoiceIds: invoices.map((invoice) => invoice.LogID),
        paymentMethod,
        ...(paymentMethod === 'CARD' ? { cardLast4: cardDigits.slice(-4) } : {}),
      });
      setInvoices([]);
      setPaymentMethod('');
      setCardForm({ holderName: '', cardNumber: '', expiry: '', cvv: '' });
      await loadInvoices();
    } catch (error: any) {
      console.error('Payment failed', error);
      setErrorMsg(error.message || error.error || t('paymentCouldNotSave'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-12 max-w-4xl mx-auto pb-12">
      <div className="flex flex-col items-center text-center space-y-4">
        <div className="flex items-center gap-4 text-slate-900 drop-shadow-sm">
          <CreditCard className="w-10 h-10 text-yellow-600" />
          <h2 className="text-4xl font-serif font-bold flex items-baseline gap-3">
            <span>{t('billingPayments')}</span>
          </h2>
        </div>
        <p className="text-slate-500 font-medium text-lg">{t('settleOutstandingBalance')}</p>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-700"></div>

        <form onSubmit={handlePayment} className="p-8 sm:p-10 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-6 bg-slate-50 p-6 sm:p-8 rounded-xl border border-slate-200">
              <h3 className="text-xl font-serif font-bold text-slate-900 pb-2 border-b border-slate-200">{t('currentBalance')}</h3>

              <div className="space-y-4">
                {isLoading ? (
                  <div className="text-slate-500 font-medium">{t('loadingInvoices')}</div>
                ) : !hasUnpaidInvoices ? (
                  <div className="text-slate-500 font-medium">{t('paymentDueEmpty')}</div>
                ) : invoices.map((invoice) => (
                  <div key={invoice.LogID} className="flex justify-between items-center text-slate-600 font-medium">
                    <span>Invoice #{invoice.LogID} - Room {invoice.Booking?.Room?.RoomNumber || 'N/A'}</span>
                    <span>{formatCurrency(Number(invoice.Amount || 0), baseCurrency)}</span>
                  </div>
                ))}

                <div className="pt-4 mt-2 border-t border-slate-200 flex justify-between items-center">
                  <span className="text-sm font-bold uppercase tracking-widest text-[#0F172A]">{t('totalDue')}</span>
                  <span className="text-3xl font-bold text-yellow-600">{formatCurrency(totalDue, baseCurrency)}</span>
                </div>
              </div>
            </div>

            {hasUnpaidInvoices ? (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">{t('selectPaymentMethod')}</h3>

                <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => chooseMethod('ONLINE_PAYMENT')}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300",
                    paymentMethod === 'ONLINE_PAYMENT'
                      ? "bg-amber-50 border-amber-400 shadow-sm"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <ShieldCheck className={cn("w-6 h-6", paymentMethod === 'ONLINE_PAYMENT' ? "text-yellow-600" : "text-slate-400")} />
                    <div className="text-left">
                      <span className={cn("block font-bold text-sm", paymentMethod === 'ONLINE_PAYMENT' ? "text-yellow-800" : "text-slate-700")}>{t('onlinePayment')}</span>
                      <span className="block text-xs text-slate-500 font-medium">{t('fastCheckout')}</span>
                    </div>
                  </div>
                  <div className={cn("w-4 h-4 rounded-full border-2", paymentMethod === 'ONLINE_PAYMENT' ? "border-yellow-500 bg-yellow-500" : "border-slate-300")}></div>
                </button>

                {paymentMethod === 'ONLINE_PAYMENT' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5 space-y-5">
                    <div className="text-center space-y-1">
                      <p className="text-sm font-bold text-slate-900">{t('paymentQrInstructions')}</p>
                    </div>

                    <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-4">
                      <img
                        src={VIETCOMBANK_QR_SRC}
                        alt="Vietcombank QR payment code"
                        className="max-w-full h-auto object-contain"
                      />
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="font-bold uppercase tracking-widest text-[10px] text-slate-400">{t('bank')}</span>
                        <span className="font-semibold text-slate-900 text-right">{ONLINE_PAYMENT_INFO.bankName}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="font-bold uppercase tracking-widest text-[10px] text-slate-400">{t('accountName')}</span>
                        <span className="font-semibold text-slate-900 text-right">{ONLINE_PAYMENT_INFO.accountName}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="font-bold uppercase tracking-widest text-[10px] text-slate-400">{t('accountNumber')}</span>
                        <span className="font-semibold text-slate-900 text-right">{ONLINE_PAYMENT_INFO.accountNumber}</span>
                      </div>
                      <div className="flex justify-between gap-4 border-t border-amber-200 pt-3">
                        <span className="font-bold uppercase tracking-widest text-[10px] text-slate-400">{t('totalDue')}</span>
                        <span className="font-bold text-yellow-700 text-right">{formatCurrency(totalDue, baseCurrency)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="font-bold uppercase tracking-widest text-[10px] text-slate-400">{t('transferNote')}</span>
                        <span className="font-semibold text-slate-900 text-right break-all">{transferNote}</span>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => chooseMethod('CARD')}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300",
                    paymentMethod === 'CARD'
                      ? "bg-amber-50 border-amber-400 shadow-sm"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <CreditCard className={cn("w-6 h-6", paymentMethod === 'CARD' ? "text-yellow-600" : "text-slate-400")} />
                    <div className="text-left">
                      <span className={cn("block font-bold text-sm", paymentMethod === 'CARD' ? "text-yellow-800" : "text-slate-700")}>{t('creditDebitCard')}</span>
                      <span className="block text-xs text-slate-500 font-medium">{t('secureOnlinePayment')}</span>
                    </div>
                  </div>
                  <div className={cn("w-4 h-4 rounded-full border-2", paymentMethod === 'CARD' ? "border-yellow-500 bg-yellow-500" : "border-slate-300")}></div>
                </button>

                {paymentMethod === 'CARD' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-amber-200 bg-amber-50/40">
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">{t('cardHolderName')}</label>
                      <input
                        value={cardForm.holderName}
                        onChange={(e) => setCardForm((prev) => ({ ...prev, holderName: e.target.value }))}
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308]"
                      />
                      {cardErrors.holderName && <p className="mt-1 text-xs font-bold text-red-500">{cardErrors.holderName}</p>}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">{t('cardNumber')}</label>
                      <input
                        value={cardForm.cardNumber}
                        onChange={(e) => setCardForm((prev) => ({ ...prev, cardNumber: e.target.value }))}
                        inputMode="numeric"
                        maxLength={23}
                        placeholder="4111 1111 1111 1111"
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308]"
                      />
                      {cardErrors.cardNumber && <p className="mt-1 text-xs font-bold text-red-500">{cardErrors.cardNumber}</p>}
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">{t('expiryDate')}</label>
                      <input
                        value={cardForm.expiry}
                        onChange={(e) => setCardForm((prev) => ({ ...prev, expiry: e.target.value }))}
                        placeholder="12/28"
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308]"
                      />
                      {cardErrors.expiry && <p className="mt-1 text-xs font-bold text-red-500">{cardErrors.expiry}</p>}
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">CVV</label>
                      <input
                        value={cardForm.cvv}
                        onChange={(e) => setCardForm((prev) => ({ ...prev, cvv: e.target.value }))}
                        inputMode="numeric"
                        maxLength={4}
                        type="password"
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EAB308]/50 focus:border-[#EAB308]"
                      />
                      {cardErrors.cvv && <p className="mt-1 text-xs font-bold text-red-500">{cardErrors.cvv}</p>}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => chooseMethod('CASH')}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300",
                    paymentMethod === 'CASH'
                      ? "bg-amber-50 border-amber-400 shadow-sm"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <Banknote className={cn("w-6 h-6", paymentMethod === 'CASH' ? "text-yellow-600" : "text-slate-400")} />
                    <div className="text-left">
                      <span className={cn("block font-bold text-sm", paymentMethod === 'CASH' ? "text-yellow-800" : "text-slate-700")}>{t('cashPayment')}</span>
                      <span className="block text-xs text-slate-500 font-medium">{t('paidAtFrontDesk')}</span>
                    </div>
                  </div>
                  <div className={cn("w-4 h-4 rounded-full border-2", paymentMethod === 'CASH' ? "border-yellow-500 bg-yellow-500" : "border-slate-300")}></div>
                </button>

                </div>
              </div>
            ) : !isLoading && !errorMsg ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50/60 p-8 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-white">
                  <CheckCircle2 size={34} />
                </div>
                <h3 className="text-2xl font-serif font-bold text-slate-900">{t('paymentCompleted')}</h3>
                <p className="mt-2 max-w-xs text-sm font-medium text-slate-500">{t('allInvoicesPaid')}</p>
              </div>
            ) : null}
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-600">
              {errorMsg}
            </div>
          )}

          {hasUnpaidInvoices && (
            <div className="flex justify-end pt-6 border-t border-slate-100">
              <button
                type="submit"
                disabled={!canPay}
                className="w-full sm:w-auto bg-[#EAB308] hover:bg-[#CA8A04] text-slate-950 font-bold uppercase tracking-widest text-sm px-10 py-4 rounded-xl shadow-[0_4px_14px_0_rgba(234,179,8,0.39)] hover:shadow-[0_6px_20px_rgba(234,179,8,0.23)] hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? t('processing') : t('payNow')}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
