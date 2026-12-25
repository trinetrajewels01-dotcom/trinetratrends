import React from 'react';
import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, loginWithGoogle } = useStore();

  if (!authModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        className="fixed inset-0"
        onClick={() => setAuthModalOpen(false)}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-[#FAF9F6] border border-[#E5DFD3] p-8 shadow-2xl">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close sign in"
          className="absolute right-4 top-4 p-1.5 text-[#645D54] hover:text-[#171513] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="font-display text-3xl text-[#171513] mb-2">Welcome to Trinetra Trends</h2>
        <p className="text-sm text-[#645D54] leading-relaxed mb-6">
          Sign in to place orders, track live delivery status, save wishlists, submit return requests, and post reviews.
        </p>

        <button
          type="button"
          onClick={() => void loginWithGoogle()}
          className="w-full py-3 px-4 bg-[#171513] text-[#FAF9F6] text-sm font-medium hover:bg-[#6E1D27] transition-colors flex items-center justify-center gap-3 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z" />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="mt-6 pt-5 border-t border-[#E5DFD3] text-xs text-[#645D54] space-y-2 leading-relaxed">
          <p className="font-medium text-[#171513]">About passwordless OTP &amp; privacy</p>
          <p>
            Verified Google Sign-In protects your account immediately without remembering a password.
            Email 6-digit OTP sign-in can also be enabled in the Firebase console whenever needed.
          </p>
          <p>
            By signing in, you agree to our Terms &amp; Conditions and data privacy practices.
          </p>
        </div>
      </div>
    </div>
  );
};
