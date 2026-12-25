import React, { useState } from 'react';
import { Instagram, MessageCircle, Send, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { submitEnquiry } from '../firebase/storeService';

export const FloatingChatWidget: React.FC = () => {
  const { user, profile, cms, setAuthModalOpen, showToast } = useStore();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setSending(true);
    try {
      await submitEnquiry({
        name: profile?.fullName || user.displayName || 'Customer',
        email: user.email || '',
        phone: profile?.phone || '',
        subject: 'Live Chat Enquiry',
        message: message.trim(),
        type: 'chat',
      });
      setMessage('');
      setSent(true);
      showToast('Message sent to Falguni Sharma’s studio.');
    } catch {
      showToast('Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-30">
      {open ? (
        <div className="w-[330px] max-w-[calc(100vw-2.5rem)] bg-[#FAF9F6] border border-[#E5DFD3] shadow-2xl flex flex-col">
          <div className="bg-[#6E1D27] text-[#FAF9F6] px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="font-display text-lg leading-tight">Studio Concierge</p>
              <p className="text-[11px] text-[#FAF9F6]/80">Trinetra Trends by Falguni Sharma</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="p-1 text-[#FAF9F6]/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 text-xs text-[#645D54]">
            <p className="leading-relaxed">
              Need sizing guidance for bridal choodi packs or custom colours on a wedding thali? Message us here or reach us directly on Instagram.
            </p>

            <a
              href={cms.instagramDmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-3 py-2.5 bg-white border border-[#E5DFD3] text-[#171513] hover:border-[#6E1D27] transition-colors"
            >
              <span className="flex items-center gap-2 font-medium">
                <Instagram className="w-4 h-4 text-[#6E1D27]" />
                <span>Direct DM {cms.instagramHandle}</span>
              </span>
              <span className="text-[#6E1D27]">Open</span>
            </a>

            {sent ? (
              <div className="p-3 bg-[#F2EFE9] text-[#171513] border border-[#E5DFD3]">
                <p className="font-medium mb-1">Enquiry received</p>
                <p className="text-[#645D54]">Our team will respond to your email shortly.</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-2 text-[#6E1D27] underline cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSend} className="space-y-2 pt-1">
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask about custom thalis, lead times, or sizing..."
                  className="w-full px-3 py-2 border border-[#E5DFD3] bg-white text-[#171513] focus:outline-none focus:border-[#6E1D27] resize-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full py-2.5 bg-[#171513] text-[#FAF9F6] font-medium hover:bg-[#6E1D27] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{user ? (sending ? 'Sending...' : 'Send Message') : 'Sign in to Chat'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open pre-purchase chat"
          className="h-12 px-4 bg-[#6E1D27] text-[#FAF9F6] shadow-lg hover:bg-[#58161E] transition-colors flex items-center gap-2 text-xs font-medium cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Need Help?</span>
        </button>
      )}
    </div>
  );
};
