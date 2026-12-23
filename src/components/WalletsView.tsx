import { useEffect, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { WalletAccount, WalletTransaction } from '../types/canteen';
import { canteenApi } from '../api/canteenApi';
import { formatCurrency, formatRelativeTime } from '../utils/format';

interface WalletsViewProps {
  wallets: WalletAccount[];
  onCreateWallet: (payload: {
    name: string;
    cardNumber: string;
    role: string;
    department: string;
    balance: number;
  }) => Promise<void>;
  onTopUp: (id: string, amount: number, note: string) => Promise<void>;
}

export function WalletsView({
  wallets,
  onCreateWallet,
  onTopUp,
}: WalletsViewProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(wallets[0]?.id ?? '');
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [topUpAmount, setTopUpAmount] = useState('25');
  const [topUpNote, setTopUpNote] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newForm, setNewForm] = useState({
    name: '',
    cardNumber: '',
    role: 'Student',
    department: '',
    balance: 25,
  });

  const activeId = selectedId || wallets[0]?.id || '';
  const activeWallet = wallets.find((w) => w.id === activeId);

  useEffect(() => {
    let mounted = true;
    if (!activeId) return;
    canteenApi.listWalletTransactions(activeId).then((txs) => {
      if (mounted) setTransactions(txs);
    });
    return () => {
      mounted = false;
    };
  }, [activeId, wallets]);

  const filtered = wallets.filter((w) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      w.name.toLowerCase().includes(q) ||
      w.cardNumber.toLowerCase().includes(q) ||
      w.department.toLowerCase().includes(q)
    );
  });

  async function handleTopUp(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWallet) return;
    setError(null);
    setBusy(true);
    try {
      const amount = parseFloat(topUpAmount);
      await onTopUp(activeWallet.id, amount, topUpNote);
      setTopUpNote('');
      const refreshed = await canteenApi.listWalletTransactions(activeWallet.id);
      setTransactions(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add funds');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await onCreateWallet(newForm);
      setCreateOpen(false);
      setNewForm({ name: '', cardNumber: '', role: 'Student', department: '', balance: 25 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create member wallet');
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Member Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E7E4] pb-4">
          <div className="relative w-full max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B64]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, card, or department"
              className="h-10 w-full rounded-lg border border-[#D8DFDA] bg-white pl-9 pr-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1B6B4A] px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#15573C]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New member
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E3E7E4] bg-white">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E3E7E4] bg-[#F8FAF8] text-xs font-medium text-[#5B6B64]">
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Card ID</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1EF]">
              {filtered.map((wallet) => {
                const selected = wallet.id === activeId;
                return (
                  <tr
                    key={wallet.id}
                    onClick={() => setSelectedId(wallet.id)}
                    className={`cursor-pointer transition-colors ${
                      selected ? 'bg-[#EFF6F2]' : 'hover:bg-[#FAFBF9]'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#14231D]">{wallet.name}</p>
                      <p className="text-xs text-[#6B7A73]">{wallet.department || 'Campus'}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#4C5D56]">
                      {wallet.cardNumber}
                    </td>
                    <td className="px-4 py-3 text-[#4C5D56]">{wallet.role}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#14231D]">
                      {formatCurrency(wallet.balance)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Wallet Ledger & Top-up */}
      <aside className="rounded-xl border border-[#E3E7E4] bg-white p-5 self-start">
        {activeWallet ? (
          <>
            <div className="border-b border-[#EEF1EF] pb-4">
              <p className="text-xs font-medium text-[#5B6B64]">
                {activeWallet.cardNumber} · {activeWallet.role}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#14231D]">
                {activeWallet.name}
              </h2>
              <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-[#1B6B4A]">
                {formatCurrency(activeWallet.balance)}
              </p>
            </div>

            <form onSubmit={handleTopUp} className="mt-4 space-y-3 border-b border-[#EEF1EF] pb-5">
              <p className="text-xs font-medium text-[#4C5D56]">Add prepaid credit</p>
              <div className="flex gap-2">
                {['10', '25', '50'].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopUpAmount(amt)}
                    className={`flex-1 rounded-md border py-1.5 font-mono text-xs font-medium tabular-nums ${
                      topUpAmount === amt
                        ? 'border-[#1B6B4A] bg-[#EAF4EF] text-[#145238]'
                        : 'border-[#D8DFDA] text-[#4C5D56] hover:bg-[#F7F8F7]'
                    }`}
                  >
                    +${amt}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.50"
                  min="1"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  aria-label="Top-up amount"
                  className="h-10 w-28 rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                />
                <input
                  type="text"
                  value={topUpNote}
                  onChange={(e) => setTopUpNote(e.target.value)}
                  placeholder="Note (optional)"
                  className="h-10 min-w-0 flex-1 rounded-lg border border-[#D8DFDA] px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>
              {error ? (
                <p className="text-xs font-medium text-[#B91C1C]">{error}</p>
              ) : null}
              <button
                type="submit"
                disabled={busy}
                className="h-10 w-full rounded-lg bg-[#14231D] text-sm font-medium text-white hover:bg-[#1F352C] disabled:opacity-60"
              >
                {busy ? 'Updating...' : `Credit ${formatCurrency(parseFloat(topUpAmount) || 0)}`}
              </button>
            </form>

            <div className="mt-4">
              <h3 className="text-xs font-medium text-[#5B6B64]">Recent ledger activity</h3>
              {transactions.length === 0 ? (
                <p className="mt-3 text-xs text-[#74837C]">No transactions recorded yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[#EEF1EF]">
                  {transactions.slice(0, 8).map((tx) => {
                    const isCredit = tx.type !== 'DEBIT';
                    return (
                      <li key={tx.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#14231D]">{tx.description}</p>
                          <p className="text-xs text-[#6B7A73]">
                            {tx.type === 'TOP_UP'
                              ? 'Top-up'
                              : tx.type === 'REFUND'
                              ? 'Refund'
                              : 'Order debit'}{' '}
                            · {formatRelativeTime(tx.timestamp)}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                            isCredit ? 'text-[#1B6B4A]' : 'text-[#14231D]'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatCurrency(tx.amount)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        ) : (
          <p className="py-12 text-center text-sm text-[#5B6B64]">
            Select a member wallet to view ledger details.
          </p>
        )}
      </aside>

      {createOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231D]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-modal-title"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-xl border border-[#DCE2DE] bg-white p-6"
          >
            <div className="flex items-center justify-between border-b border-[#EEF1EF] pb-3">
              <h2 id="wallet-modal-title" className="font-display text-xl font-semibold text-[#14231D]">
                Create member wallet
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#5B6B64] hover:bg-[#F3F5F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="wal-name" className="block text-xs font-medium text-[#4C5D56]">
                  Full name
                </label>
                <input
                  id="wal-name"
                  required
                  value={newForm.name}
                  onChange={(e) => setNewForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="wal-card" className="block text-xs font-medium text-[#4C5D56]">
                    Card ID
                  </label>
                  <input
                    id="wal-card"
                    value={newForm.cardNumber}
                    onChange={(e) => setNewForm((f) => ({ ...f, cardNumber: e.target.value }))}
                    placeholder="Auto-assigned"
                    className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm focus:border-[#1B6B4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="wal-role" className="block text-xs font-medium text-[#4C5D56]">
                    Role
                  </label>
                  <select
                    id="wal-role"
                    value={newForm.role}
                    onChange={(e) => setNewForm((f) => ({ ...f, role: e.target.value }))}
                    className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                  >
                    <option value="Student">Student</option>
                    <option value="Faculty">Faculty</option>
                    <option value="Staff">Staff</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="wal-dept" className="block text-xs font-medium text-[#4C5D56]">
                    Department
                  </label>
                  <input
                    id="wal-dept"
                    value={newForm.department}
                    onChange={(e) => setNewForm((f) => ({ ...f, department: e.target.value }))}
                    placeholder="Physics"
                    className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 text-sm focus:border-[#1B6B4A] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="wal-bal" className="block text-xs font-medium text-[#4C5D56]">
                    Opening balance ($)
                  </label>
                  <input
                    id="wal-bal"
                    type="number"
                    min="0"
                    step="1"
                    value={newForm.balance}
                    onChange={(e) =>
                      setNewForm((f) => ({ ...f, balance: parseFloat(e.target.value) || 0 }))
                    }
                    className="mt-1 h-10 w-full rounded-lg border border-[#D8DFDA] px-3 font-mono text-sm tabular-nums focus:border-[#1B6B4A] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="h-10 rounded-lg border border-[#D8DFDA] px-4 text-sm font-medium text-[#14231D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-lg bg-[#1B6B4A] px-5 text-sm font-semibold text-white hover:bg-[#15573C]"
              >
                Create wallet
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
