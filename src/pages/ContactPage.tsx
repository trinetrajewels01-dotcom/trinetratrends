import React, { useState } from 'react';
import { Instagram, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { submitEnquiry } from '../firebase/storeService';
import {
  extractIndianPhoneDigits,
  formatIndianPhone,
  isValidIndianPhoneDigits,
} from '../utils/indiaLocation';

export const ContactPage: React.FC = () => {
  const { cms, user, profile, setAuthModalOpen, showToast } = useStore();
  const [form, setForm] = useState({
    name: profile?.fullName || '',
    email: user?.email || '',
    phone: extractIndianPhoneDigits(profile?.phone || ''),
    subject: 'Custom Wedding Thali Enquiry',
    message: '',
    type: 'custom_thali' as 'contact' | 'custom_thali' | 'support',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (form.phone && !isValidIndianPhoneDigits(form.phone)) {
      showToast('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      await submitEnquiry({
        name: form.name || profile?.fullName || 'Customer',
        email: form.email || user.email || '',
        phone: form.phone ? formatIndianPhone(form.phone) : '',
        subject: form.subject,
        message: form.message,
        type: form.type,
      });
      setSubmitted(true);
      setForm((p) => ({ ...p, message: '' }));
      showToast('Your enquiry has been sent to Falguni Sharma’s studio.');
    } catch {
      showToast('Could not submit enquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="pb-8 border-b border-[#E5DFD3] mb-12">
        <p className="text-xs uppercase tracking-widest text-[#9E7C43] mb-2">Get in Touch</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#171513]">Contact Studio</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-8">
          <p className="text-sm text-[#645D54] leading-relaxed">
            For bespoke wedding thalis, matching bridal choodi sets, bulk gifting enquiries, or order assistance, reach out directly on Instagram DM or send us an enquiry.
          </p>

          {/* Featured Instagram DM Card */}
          <div className="p-6 bg-[#6E1D27] text-[#FAF9F6] space-y-4">
            <div className="flex items-center gap-3">
              <Instagram className="w-6 h-6" />
              <div>
                <p className="text-xs uppercase tracking-wider text-[#FAF9F6]/80">Instagram Direct</p>
                <p className="font-display text-2xl leading-tight">{cms.instagramHandle}</p>
              </div>
            </div>
            <p className="text-xs text-[#FAF9F6]/85 leading-relaxed">
              Fastest response for colour matching, custom nameplate thalis, and bangle size checks.
            </p>
            <a
              href={cms.instagramDmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FAF9F6] text-[#171513] text-xs font-semibold hover:bg-[#EAE4D9] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>Send Direct DM</span>
            </a>
          </div>

          <div className="space-y-4 text-sm text-[#171513]">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#9E7C43] mt-1 shrink-0" />
              <div>
                <p className="text-xs text-[#645D54]">Email</p>
                <a href={`mailto:${cms.contactEmail}`} className="hover:text-[#6E1D27]">{cms.contactEmail}</a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#9E7C43] mt-1 shrink-0" />
              <div>
                <p className="text-xs text-[#645D54]">Phone / WhatsApp</p>
                <p className="tabular-nums">{cms.contactPhone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#9E7C43] mt-1 shrink-0" />
              <div>
                <p className="text-xs text-[#645D54]">Studio</p>
                <p>{cms.storeAddress}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="p-10 bg-white border border-[#E5DFD3] text-center space-y-4">
              <h2 className="font-display text-3xl text-[#171513]">Enquiry Received</h2>
              <p className="text-sm text-[#645D54]">
                Thank you for writing to Trinetra Trends by Falguni Sharma. We will reply shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-6 py-2.5 border border-[#171513] text-xs font-medium cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white border border-[#E5DFD3] p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl text-[#171513]">Write to Us</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Phone (India +91)</label>
                  <div className="flex border border-[#E5DFD3] bg-[#FAF9F6] focus-within:border-[#6E1D27]">
                    <span className="inline-flex items-center px-3 bg-[#F2EFE9] border-r border-[#E5DFD3] text-sm font-medium text-[#171513] select-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="9876543210"
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: extractIndianPhoneDigits(e.target.value) }))}
                      className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#FAF9F6] focus:outline-none tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171513] mb-1">Enquiry Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as typeof form.type }))}
                    className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                  >
                    <option value="custom_thali">Custom Wedding Thali</option>
                    <option value="contact">General Question</option>
                    <option value="support">Order Support</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171513] mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171513] mb-1">Message</label>
                <textarea
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Tell us about your ceremony date, desired pieces, colours, or quantity..."
                  className="w-full px-3 py-2 text-sm border border-[#E5DFD3] bg-[#FAF9F6]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-[#171513] text-white text-sm font-medium hover:bg-[#6E1D27] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{user ? (submitting ? 'Sending...' : 'Send Enquiry') : 'Sign in to Submit Enquiry'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
