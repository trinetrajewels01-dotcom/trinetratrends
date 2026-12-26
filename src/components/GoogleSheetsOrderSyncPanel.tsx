import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  ShieldCheck,
  Unlink,
} from 'lucide-react';
import {
  SheetsApiError,
  clearCachedSheetsToken,
  connectGoogleSheets,
  createOrderSpreadsheet,
  extractSpreadsheetId,
  fetchGoogleSheetsConfigAdmin,
  fetchSpreadsheetMetadata,
  getCachedSheetsToken,
  getDefaultStoreBaseUrl,
  removeGoogleSheetsConfigAdmin,
  saveGoogleSheetsConfigAdmin,
  syncOrdersToSheet,
} from '../services/googleSheetsService';
import type { GoogleSheetsConfig, Order } from '../types/store';

export interface PendingSheetAction {
  kind: 'sync_single' | 'sync_confirmed' | 'sync_all' | 'unlink';
  title: string;
  description: string;
  confirmLabel: string;
  ordersToSync?: Order[];
}

function isConfirmedOrder(order: Order): boolean {
  return (
    order.paymentStatus === 'payment_confirmed' ||
    order.paymentStatus === 'paid' ||
    order.status === 'payment_confirmed' ||
    order.status === 'ready_for_dispatch' ||
    order.status === 'packed' ||
    order.status === 'shipping' ||
    order.status === 'shipped' ||
    order.status === 'arrived_at_city' ||
    order.status === 'arriving_today' ||
    order.status === 'order_completed' ||
    order.status === 'delivered'
  );
}

const OfficialGoogleButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}> = ({ onClick, disabled, label = 'Sign in with Google' }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-[#747775] text-[#1F1F1F] text-xs font-medium rounded-full hover:bg-[#F8F9FA] active:bg-[#F1F3F4] transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
  >
    <svg className="w-4 h-4 shrink-0" version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
    <span>{label}</span>
  </button>
);

export const GoogleSheetsOrderSyncPanel: React.FC<{
  orders: Order[];
  showToast: (msg: string) => void;
  externalPendingAction: PendingSheetAction | null;
  onClearExternalAction: () => void;
  onConfigChange?: (config: GoogleSheetsConfig | null, hasToken: boolean) => void;
}> = ({
  orders,
  showToast,
  externalPendingAction,
  onClearExternalAction,
  onConfigChange,
}) => {
  const [config, setConfig] = useState<GoogleSheetsConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getCachedSheetsToken()));
  const [connecting, setConnecting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [linking, setLinking] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [sheetInput, setSheetInput] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState(() => getDefaultStoreBaseUrl());
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsReauth, setNeedsReauth] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingSheetAction | null>(null);

  const activeModalAction = pendingAction || externalPendingAction;

  const notifyParent = useCallback(
    (nextCfg: GoogleSheetsConfig | null, nextToken: boolean) => {
      onConfigChange?.(nextCfg, nextToken);
    },
    [onConfigChange],
  );

  useEffect(() => {
    let active = true;
    void fetchGoogleSheetsConfigAdmin().then((cfg) => {
      if (!active) return;
      setConfig(cfg);
      if (cfg?.storeBaseUrl) setBaseUrlInput(cfg.storeBaseUrl);
      const tokenAlive = Boolean(getCachedSheetsToken());
      setHasToken(tokenAlive);
      notifyParent(cfg, tokenAlive);
      setLoadingConfig(false);
    });
    return () => {
      active = false;
    };
  }, [notifyParent]);

  const handleConnect = async () => {
    setConnecting(true);
    setErrorMsg('');
    setNeedsReauth(false);
    try {
      await connectGoogleSheets();
      setHasToken(true);
      notifyParent(config, true);
      showToast('Google Sheets connected for this admin session.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not connect Google Sheets.';
      if (msg.includes('user-mismatch')) {
        setErrorMsg('Please select the same admin Google account you used to sign in.');
      } else if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(msg);
      }
    } finally {
      setConnecting(false);
    }
  };

  const handleCreateSheet = async () => {
    const token = getCachedSheetsToken();
    if (!token) {
      setNeedsReauth(true);
      setErrorMsg('Connect Google Sheets first using Sign in with Google.');
      return;
    }
    setCreating(true);
    setErrorMsg('');
    try {
      const created = await createOrderSpreadsheet(token);
      const nextCfg: GoogleSheetsConfig = {
        ...created,
        storeBaseUrl: baseUrlInput.trim() || getDefaultStoreBaseUrl(),
      };
      await saveGoogleSheetsConfigAdmin(nextCfg);
      setConfig(nextCfg);
      notifyParent(nextCfg, true);
      showToast('Private Google Sheet created and linked for order syncing.');
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        setHasToken(false);
        setNeedsReauth(true);
        notifyParent(config, false);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Could not create Google Sheet.');
    } finally {
      setCreating(false);
    }
  };

  const handleLinkExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getCachedSheetsToken();
    if (!token) {
      setNeedsReauth(true);
      setErrorMsg('Connect Google Sheets first using Sign in with Google.');
      return;
    }
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setErrorMsg('Please paste a valid Google Sheets URL or spreadsheet ID.');
      return;
    }
    setLinking(true);
    setErrorMsg('');
    try {
      const meta = await fetchSpreadsheetMetadata(id, token);
      const nextCfg: GoogleSheetsConfig = {
        spreadsheetId: meta.spreadsheetId,
        spreadsheetUrl: meta.spreadsheetUrl,
        sheetName: meta.sheetName,
        storeBaseUrl: baseUrlInput.trim() || getDefaultStoreBaseUrl(),
        lastSyncedAt: config?.lastSyncedAt || '',
      };
      await saveGoogleSheetsConfigAdmin(nextCfg);
      setConfig(nextCfg);
      setSheetInput('');
      notifyParent(nextCfg, true);
      showToast(`Connected "${meta.title}" (${meta.sheetName}).`);
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        setHasToken(false);
        setNeedsReauth(true);
        notifyParent(config, false);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Could not verify access to that Google Sheet.');
    } finally {
      setLinking(false);
    }
  };

  const handleSaveBaseUrl = async () => {
    if (!config) return;
    const cleaned = baseUrlInput.trim() || getDefaultStoreBaseUrl();
    const nextCfg: GoogleSheetsConfig = { ...config, storeBaseUrl: cleaned };
    await saveGoogleSheetsConfigAdmin(nextCfg);
    setConfig(nextCfg);
    notifyParent(nextCfg, hasToken);
    showToast('Product link base URL saved.');
  };

  const handleCopyLink = async () => {
    if (!config?.spreadsheetUrl) return;
    try {
      await navigator.clipboard.writeText(config.spreadsheetUrl);
      setCopied(true);
      showToast('Google Sheet link copied.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Please select and copy the sheet link manually.');
    }
  };

  const closeModal = () => {
    setPendingAction(null);
    onClearExternalAction();
  };

  const handleConfirmAction = async () => {
    if (!activeModalAction) return;

    if (activeModalAction.kind === 'unlink') {
      setSyncing(true);
      try {
        await removeGoogleSheetsConfigAdmin();
        clearCachedSheetsToken();
        setConfig(null);
        setHasToken(false);
        notifyParent(null, false);
        showToast('Google Sheet unlinked from storefront.');
      } catch {
        setErrorMsg('Could not unlink Google Sheet.');
      } finally {
        setSyncing(false);
        closeModal();
      }
      return;
    }

    if (!config) {
      closeModal();
      return;
    }

    const token = getCachedSheetsToken();
    if (!token) {
      setHasToken(false);
      setNeedsReauth(true);
      setErrorMsg('Please sign in with Google to reconnect Google Sheets before syncing.');
      closeModal();
      return;
    }

    const targetOrders = activeModalAction.ordersToSync || [];
    if (targetOrders.length === 0) {
      showToast('No matching orders to sync.');
      closeModal();
      return;
    }

    setSyncing(true);
    setErrorMsg('');
    try {
      const effectiveCfg: GoogleSheetsConfig = {
        ...config,
        storeBaseUrl: baseUrlInput.trim() || config.storeBaseUrl || getDefaultStoreBaseUrl(),
      };
      const result = await syncOrdersToSheet(effectiveCfg, targetOrders, token);
      const updatedCfg: GoogleSheetsConfig = {
        ...effectiveCfg,
        sheetName: result.sheetName,
        spreadsheetUrl: result.spreadsheetUrl,
        lastSyncedAt: new Date().toISOString(),
      };
      await saveGoogleSheetsConfigAdmin(updatedCfg);
      setConfig(updatedCfg);
      notifyParent(updatedCfg, true);
      showToast(
        `Google Sheet updated: ${result.added} row${result.added === 1 ? '' : 's'} added, ${result.updated} updated.`,
      );
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        setHasToken(false);
        setNeedsReauth(true);
        notifyParent(config, false);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update Google Sheet.');
    } finally {
      setSyncing(false);
      closeModal();
    }
  };

  const confirmedOrders = orders.filter(isConfirmedOrder);

  return (
    <div className="bg-white border border-[#E5DFD3] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 bg-[#EAF3EE] border border-[#B8DAC7] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4 text-[#1D5B47]" />
          </div>
          <div>
            <h3 className="font-display text-xl text-[#171513] leading-tight">
              Google Sheets Order Sync
            </h3>
            <p className="text-[11px] text-[#645D54] mt-0.5 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1D5B47] shrink-0" />
              <span>
                Admin-only private sheet · saves full order details, UPI reference, status, refunds &amp; clickable product links
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasToken ? (
            <OfficialGoogleButton
              onClick={() => void handleConnect()}
              disabled={connecting}
              label={connecting ? 'Connecting...' : 'Sign in with Google'}
            />
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#1D5B47] bg-[#EAF3EE] border border-[#B8DAC7]">
              <Check className="w-3.5 h-3.5" />
              <span>Google Sheets Connected</span>
            </span>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-[#FBF0F1] border border-[#E7C2C7] text-xs text-[#6E1D27] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </span>
          {needsReauth && (
            <button
              type="button"
              onClick={() => void handleConnect()}
              className="underline font-semibold cursor-pointer"
            >
              Reconnect with Google
            </button>
          )}
        </div>
      )}

      {loadingConfig ? (
        <div className="text-xs text-[#645D54] py-2">Loading Google Sheets settings...</div>
      ) : config ? (
        <div className="space-y-3 pt-2 border-t border-[#E5DFD3]">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F6] border border-[#E5DFD3] px-3.5 py-2.5 text-xs">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-wider text-[#645D54]">
                Linked Sheet ({config.sheetName})
              </p>
              <a
                href={config.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#6E1D27] hover:underline break-all inline-flex items-center gap-1 mt-0.5"
              >
                <span>{config.spreadsheetUrl}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              {config.lastSyncedAt && (
                <p className="text-[10px] text-[#645D54] mt-0.5">
                  Last synced: {new Date(config.lastSyncedAt).toLocaleString()}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="px-2.5 py-1.5 border border-[#E5DFD3] bg-white text-[#171513] hover:border-[#6E1D27] inline-flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#1D5B47]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
              <a
                href={config.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 bg-[#171513] text-white hover:bg-[#6E1D27] inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Sheet</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  setPendingAction({
                    kind: 'unlink',
                    title: 'Unlink Google Sheet?',
                    description:
                      'This removes the link from the Trinetra Trends Admin Console. Your Google Sheet file and existing rows will not be deleted.',
                    confirmLabel: 'Unlink Sheet',
                  })
                }
                className="px-2.5 py-1.5 border border-[#E5DFD3] bg-white text-[#645D54] hover:text-[#6E1D27] hover:border-[#6E1D27] inline-flex items-center gap-1 cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Unlink</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 text-xs">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[10px] uppercase tracking-wider text-[#645D54] mb-1">
                Storefront URL for Product Links
              </label>
              <div className="flex gap-1.5">
                <input
                  type="url"
                  value={baseUrlInput}
                  onChange={(e) => setBaseUrlInput(e.target.value)}
                  placeholder="https://trinetratrends.vercel.app/"
                  className="flex-1 px-2.5 py-1.5 border border-[#E5DFD3] bg-[#FAF9F6] text-[11px] font-mono"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveBaseUrl()}
                  className="px-3 py-1.5 border border-[#E5DFD3] bg-white hover:border-[#171513] text-[11px] cursor-pointer"
                >
                  Save URL
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={syncing || confirmedOrders.length === 0}
                onClick={() => {
                  if (!hasToken) {
                    setNeedsReauth(true);
                    setErrorMsg('Please sign in with Google to sync confirmed orders.');
                    return;
                  }
                  setPendingAction({
                    kind: 'sync_confirmed',
                    title: 'Sync Confirmed Orders to Google Sheet?',
                    description: `This will add or update ${confirmedOrders.length} confirmed order row${confirmedOrders.length === 1 ? '' : 's'} (including product links and payment details) in "${config.sheetName}".`,
                    confirmLabel: `Sync ${confirmedOrders.length} Confirmed`,
                    ordersToSync: confirmedOrders,
                  });
                }}
                className="px-3.5 py-1.5 bg-[#1D5B47] text-white font-medium hover:bg-[#164636] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync Confirmed ({confirmedOrders.length})</span>
              </button>
              <button
                type="button"
                disabled={syncing || orders.length === 0}
                onClick={() => {
                  if (!hasToken) {
                    setNeedsReauth(true);
                    setErrorMsg('Please sign in with Google to sync all orders.');
                    return;
                  }
                  setPendingAction({
                    kind: 'sync_all',
                    title: 'Sync All Orders to Google Sheet?',
                    description: `This will add new rows or update existing rows for all ${orders.length} order${orders.length === 1 ? '' : 's'} in "${config.sheetName}" matched by Order Number.`,
                    confirmLabel: `Sync All (${orders.length})`,
                    ordersToSync: orders,
                  });
                }}
                className="px-3.5 py-1.5 border border-[#171513] text-[#171513] font-medium hover:bg-[#171513] hover:text-white disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync All ({orders.length})</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#645D54]">
            Tip: Inside Google Sheets, click <strong>Share</strong> and keep access <strong>Restricted</strong>—add only admin emails (<strong>bhageshsharma0228@gmail.com</strong>, <strong>trinetrajewels01@gmail.com</strong>) as Editors so only admins and this Admin Console can update rows.
          </p>
        </div>
      ) : (
        <div className="pt-3 border-t border-[#E5DFD3] space-y-3 text-xs">
          <p className="text-[#645D54]">
            {hasToken
              ? 'Create a brand-new private Google Sheet or paste the link to your existing orders sheet.'
              : 'Sign in with Google above to create a private orders spreadsheet or connect your existing Google Sheet.'}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!hasToken || creating}
              onClick={() => void handleCreateSheet()}
              className="px-4 py-2 bg-[#6E1D27] text-white font-medium hover:bg-[#58161E] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{creating ? 'Creating Sheet...' : 'Create New Order Sheet'}</span>
            </button>

            <form onSubmit={handleLinkExisting} className="flex flex-1 min-w-[260px] gap-2">
              <input
                type="text"
                value={sheetInput}
                onChange={(e) => setSheetInput(e.target.value)}
                placeholder="Or paste existing Google Sheet URL or ID..."
                disabled={!hasToken}
                className="flex-1 px-3 py-2 border border-[#E5DFD3] bg-[#FAF9F6] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!hasToken || linking || !sheetInput.trim()}
                className="px-3.5 py-2 border border-[#171513] text-[#171513] font-medium hover:bg-[#171513] hover:text-white disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{linking ? 'Linking...' : 'Link Sheet'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mandatory Confirmation Dialog for Mutating / Syncing Google Sheet Data */}
      {activeModalAction && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            className="fixed inset-0"
            onClick={syncing ? undefined : closeModal}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sheets-confirm-title"
            className="relative z-10 w-full max-w-md bg-white border border-[#E5DFD3] p-6 shadow-2xl space-y-4"
          >
            <h4 id="sheets-confirm-title" className="font-display text-2xl text-[#171513]">
              {activeModalAction.title}
            </h4>
            <p className="text-xs text-[#645D54] leading-relaxed">
              {activeModalAction.description}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={syncing}
                onClick={closeModal}
                className="px-4 py-2 border border-[#E5DFD3] text-xs text-[#645D54] hover:text-[#171513] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleConfirmAction()}
                className="px-4 py-2 bg-[#6E1D27] text-white text-xs font-medium hover:bg-[#58161E] disabled:opacity-60 cursor-pointer"
              >
                {syncing ? 'Updating Sheet...' : activeModalAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
