import React from 'react';
import { Instagram } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_LOGO_URL } from '../utils/routing';
import { resolveAssetUrl } from './SmartImage';

export const Footer: React.FC = () => {
  const { navigate, cms, isAdmin } = useStore();

  return (
    <footer className="bg-[#171513] text-[#EAE4D9] border-t border-[#2B2622]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand */}
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            <img
              src={resolveAssetUrl(BRAND_LOGO_URL)}
              alt="Trinetra Trends logo"
              className="w-14 h-14 rounded-full object-cover border border-[#C8B288]/60 bg-[#FAF9F6] shrink-0"
            />
            <div>
              <p className="font-cursive text-3xl text-[#FAF9F6] leading-none">Trinetra Trends</p>
              <p className="text-xs text-[#C7BFA9] mt-1 tracking-wide">by Falguni Sharma</p>
            </div>
          </div>
          <p className="text-xs text-[#B6AD9D] leading-relaxed max-w-xs">
            Handcrafted bridal jewellery, customised decorated wedding pooja thalis, choodi gift packs, mangalsutras, and heirloom earrings.
          </p>
          <a
            href={cms.instagramDmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs text-[#FAF9F6] hover:text-[#D9B675] transition-colors"
          >
            <Instagram className="w-4 h-4" />
            <span>DM {cms.instagramHandle}</span>
          </a>
        </div>

        {/* Shop */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#C8B288] mb-4">
            Collections
          </h3>
          <ul className="space-y-2.5 text-xs text-[#CFC7B8]">
            {['Jewellery', 'Wedding Thalis', 'Choodi Gift Packs', 'Mangalsutra', 'Earrings', 'Bracelets'].map((cat) => (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'products', category: cat })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {cat}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Customer Care */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#C8B288] mb-4">
            Customer Care
          </h3>
          <ul className="space-y-2.5 text-xs text-[#CFC7B8]">
            <li>
              <button type="button" onClick={() => navigate({ name: 'account' })} className="hover:text-white transition-colors cursor-pointer">
                Account &amp; Returns
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ name: 'contact' })} className="hover:text-white transition-colors cursor-pointer">
                Contact &amp; Custom Orders
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ name: 'terms' })} className="hover:text-white transition-colors cursor-pointer">
                Terms &amp; Conditions
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ name: 'refund-policy' })} className="hover:text-white transition-colors cursor-pointer">
                Refund &amp; Return Policy
              </button>
            </li>
          </ul>
        </div>

        {/* Contact & Admin */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#C8B288] mb-4">
            Studio Contact
          </h3>
          <div className="space-y-2 text-xs text-[#CFC7B8] leading-relaxed">
            <p>{cms.storeAddress}</p>
            <p>
              <a href={`mailto:${cms.contactEmail}`} className="hover:text-white transition-colors">
                {cms.contactEmail}
              </a>
            </p>
            <p className="tabular-nums">{cms.contactPhone}</p>
          </div>
          <div className="mt-5 pt-4 border-t border-[#2B2622] flex flex-wrap gap-4 text-[11px] text-[#A89E8E]">
            <a href={`${import.meta.env.BASE_URL}robots.txt`} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
              robots.txt
            </a>
            <a href={`${import.meta.env.BASE_URL}sitemap.xml`} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
              sitemap.xml
            </a>
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate({ name: 'admin' })}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Admin Console
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-[#2B2622] py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#9E9586]">
          <p>© {new Date().getFullYear()} Trinetra Trends by Falguni Sharma. All rights reserved.</p>
          <p>Handcrafted in India · Worldwide Enquiry via Instagram DM</p>
        </div>
      </div>
    </footer>
  );
};
