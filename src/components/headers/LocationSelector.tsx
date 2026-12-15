'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, ChevronDown, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useAddressStore } from '@/features/addresses/store/useAddressStore';
import AddressSelector from '@/features/addresses/components/AddressSelector';

export const LocationSelector: React.FC = () => {
  const router = useRouter();
  const { user } = useAuthStore();
  const { addresses, fetchAddresses } = useAddressStore();
  const [isOpen, setIsOpen] = useState(false);
  const [guestPostalCode, setGuestPostalCode] = useState('');
  const [guestLocation, setGuestLocation] = useState('');
  const selectorRef = useRef<HTMLDivElement>(null);

  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

  useEffect(() => {
    const saved = localStorage.getItem('deedamart_guest_postal_code');
    if (saved) {
      setGuestPostalCode(saved);
      setGuestLocation(saved);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      void fetchAddresses();
    }
  }, [user?.id, fetchAddresses]);

  // Click outside and escape handling
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const postalCode = guestPostalCode.trim();

    if (!/^\d{6}$/.test(postalCode)) {
      toast.error('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    localStorage.setItem('deedamart_guest_postal_code', postalCode);
    setGuestLocation(postalCode);
    setIsOpen(false);
    toast.success(`Delivery location set to PIN ${postalCode}`);
  };

  return (
    <div ref={selectorRef} className="relative hidden xl:block shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/60 hover:bg-slate-100/70 transition-colors text-left cursor-pointer group"
        aria-label="Select delivery location"
        aria-expanded={isOpen}
      >
        <MapPin size={15} className="text-indigo-600 shrink-0 group-hover:scale-105 transition-transform" />
        <div className="flex flex-col">
          <span className="text-[10px] text-slate-500 font-medium leading-none">Deliver to</span>
          <span className="text-xs font-semibold text-slate-900 leading-tight truncate max-w-[130px]">
            {user ? (
              defaultAddress ? (
                `${defaultAddress.label} - ${defaultAddress.postalCode}`
              ) : (
                'Select address'
              )
            ) : guestLocation ? (
              `PIN: ${guestLocation}`
            ) : (
              'Enter PIN'
            )}
          </span>
        </div>
        <ChevronDown size={13} className="text-slate-400 group-hover:text-slate-600 transition-colors ml-0.5" />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 z-50 animate-fade-in w-80">
          {user ? (
            <AddressSelector
              onClose={() => setIsOpen(false)}
              onSelect={(address) => {
                void useAddressStore.getState().setDefaultAddress(address.id);
                setIsOpen(false);
              }}
              onAddAddress={() => {
                setIsOpen(false);
                router.push('/addresses');
              }}
              onManageAddresses={() => {
                setIsOpen(false);
                router.push('/addresses');
              }}
            />
          ) : (
            <form
              onSubmit={handleGuestSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Set delivery location
                </h2>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                  aria-label="Close delivery location dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Enter your 6-digit Indian PIN code to set your delivery area.
              </p>

              <label
                htmlFor="guest-postal-code"
                className="mt-4 block text-sm font-medium text-slate-700"
              >
                PIN code
              </label>

              <input
                id="guest-postal-code"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                pattern="[0-9]{6}"
                required
                value={guestPostalCode}
                onChange={(event) =>
                  setGuestPostalCode(
                    event.target.value.replace(/\D/g, '').slice(0, 6)
                  )
                }
                placeholder="e.g. 143001"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />

              <button
                type="submit"
                className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Save delivery location
              </button>

              <p className="mt-3 text-xs text-slate-500">
                You can browse without signing in. This PIN code does not
                represent a verified street address or guarantee delivery.
              </p>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default LocationSelector;
