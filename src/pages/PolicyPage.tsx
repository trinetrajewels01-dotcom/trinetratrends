import React from 'react';
import { useStore } from '../context/StoreContext';

interface PolicyPageProps {
  kind: 'terms' | 'refund';
}

export const PolicyPage: React.FC<PolicyPageProps> = ({ kind }) => {
  const { cms, navigate } = useStore();
  const isTerms = kind === 'terms';
  const title = isTerms ? 'Terms & Conditions' : 'Refund & Return Policy';
  const content = isTerms ? cms.tcContent : cms.refundPolicyContent;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-2">Store Policies</p>
      <h1 className="font-display text-4xl sm:text-5xl text-[#171513] pb-6 border-b border-[#E5DFD3] mb-8">
        {title}
      </h1>

      <div className="space-y-5 text-[15px] text-[#453F38] leading-relaxed whitespace-pre-line">
        {content}
      </div>

      <div className="mt-12 pt-6 border-t border-[#E5DFD3] flex flex-wrap gap-4 text-xs">
        <button
          type="button"
          onClick={() => navigate({ name: isTerms ? 'refund-policy' : 'terms' })}
          className="text-[#6E1D27] hover:underline cursor-pointer"
        >
          Read {isTerms ? 'Refund & Return Policy' : 'Terms & Conditions'}
        </button>
        <button
          type="button"
          onClick={() => navigate({ name: 'contact' })}
          className="text-[#645D54] hover:text-[#171513] underline cursor-pointer"
        >
          Questions? Contact Studio
        </button>
      </div>
    </div>
  );
};
