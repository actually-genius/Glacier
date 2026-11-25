import React, { useEffect, useState } from 'react';
import {
  Check,
  FileUp,
  KeyRound,
  Lock,
  Palette,
  Pin,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  X,
} from 'lucide-react';
import { DEVICE_THEMES, DeviceThemeId } from '../lib/themes';
import { AccountUser, BoardSummary, UserRole } from '../types';

export const AuthModal: React.FC<{
  open: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: AccountUser) => void;
}> = ({ open, initialMode = 'login', onClose, onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode, open]);

  if (!open) return null;

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      const url = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          displayName: displayName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed');
        return;
      }
      onSuccess(data.user);
    } catch {
      setError('Network error while authenticating');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-[410px] rounded-2xl border border-[var(--border-strong)] bg-[var(--panel)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 id="auth-modal-title" className="text-lg font-bold text-[var(--text)]">
            {mode === 'register' ? 'Create Glacier Account' : 'Sign in to Glacier'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-[var(--card-hover)] text-[var(--text)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-[var(--card-hover)] text-[var(--text)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label htmlFor="auth-username" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Username {mode === 'register' ? '(English letters, numbers, _, saved lowercase)' : ''}
            </label>
            <input
              id="auth-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. arctic_fox"
              autoComplete="username"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-displayname" className="mb-1 block text-xs font-medium text-[var(--muted)]">
                Display name (can be anything, optional)
              </label>
              <input
                id="auth-displayname"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Arctic Fox ❄️✨"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="current-password"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          {error && (
            <div role="alert" className="text-xs font-medium text-[var(--danger)]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {busy ? 'Please wait...' : mode === 'register' ? 'Create account' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const ChangeAdminCredentialsModal: React.FC<{
  open: boolean;
  onUpdated: (user: AccountUser) => void;
}> = ({ open, onUpdated }) => {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/change-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          displayName: displayName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update credentials');
        return;
      }
      onUpdated(data.user);
    } catch {
      setError('Network error while updating credentials');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="force-admin-title"
    >
      <div className="w-full max-w-[430px] rounded-2xl border border-[var(--amber)] bg-[var(--panel)] p-6 shadow-2xl">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-[var(--amber)]">
            <KeyRound size={20} />
          </div>
          <div>
            <h3 id="force-admin-title" className="text-base font-bold text-[var(--text)]">
              Update Default Admin Credentials
            </h3>
            <p className="text-xs text-[var(--muted)]">
              First-time admin login detected. Set a new username and password to continue.
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="new-admin-user" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              New owner username (English letters, numbers, _, saved lowercase)
            </label>
            <input
              id="new-admin-user"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. glacier_owner"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div>
            <label htmlFor="new-admin-display" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Display name (can be anything, optional)
            </label>
            <input
              id="new-admin-display"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Studio Owner"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div>
            <label htmlFor="new-admin-pass" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              New password (6+ chars, cannot be &quot;admin&quot;)
            </label>
            <input
              id="new-admin-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Strong password"
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          {error && (
            <div role="alert" className="text-xs font-medium text-[var(--danger)]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {busy ? 'Saving...' : 'Save New Admin Credentials'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const DeviceThemeModal: React.FC<{
  open: boolean;
  isFirstLoginPrompt?: boolean;
  currentTheme: DeviceThemeId;
  onSelectTheme: (theme: DeviceThemeId) => void;
  onClose: () => void;
}> = ({ open, isFirstLoginPrompt = false, currentTheme, onSelectTheme, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
    >
      <div className="w-full max-w-[540px] rounded-2xl border border-[var(--border-strong)] bg-[var(--panel)] p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--ice)]">
              <Palette size={20} />
            </div>
            <div>
              <h3 id="theme-modal-title" className="text-lg font-bold text-[var(--text)]">
                {isFirstLoginPrompt ? 'Choose Theme for This Device' : 'Device Settings & Theme'}
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Themes are saved per device (independent of your account) and can be changed anytime in Settings.
              </p>
            </div>
          </div>
          {!isFirstLoginPrompt && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {DEVICE_THEMES.map((t) => {
            const active = t.id === currentTheme;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTheme(t.id)}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-[var(--ice)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-strong)] hover:bg-[var(--card-hover)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      background: t.swatches.bg,
                      borderColor: t.swatches.border,
                    }}
                  >
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{ background: t.swatches.accent }}
                    />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[var(--text)]">{t.name}</div>
                    <div className="text-[11px] text-[var(--muted)]">{t.subtitle}</div>
                  </div>
                </div>
                {active && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                    <Check size={14} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              onSelectTheme(currentTheme);
              onClose();
            }}
            className="rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            {isFirstLoginPrompt ? 'Continue with Selected Theme' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AdminPanelModal: React.FC<{
  open: boolean;
  user: AccountUser | null;
  boards: BoardSummary[];
  coverRefreshMinutes: number;
  autoDeleteDays: number | null;
  onClose: () => void;
  onRefreshBoards: () => void;
  onUpdateRefreshMinutes: (minutes: number) => void;
  onUpdateAutoDeleteDays: (days: number | null) => void;
}> = ({
  open,
  user,
  boards,
  coverRefreshMinutes,
  autoDeleteDays,
  onClose,
  onRefreshBoards,
  onUpdateRefreshMinutes,
  onUpdateAutoDeleteDays,
}) => {
  const isOwner = user?.role === 'owner';
  const [usersList, setUsersList] = useState<AccountUser[]>([]);
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminRole, setAdminRole] = useState<UserRole>('moderator');
  const [refreshDraft, setRefreshDraft] = useState(String(coverRefreshMinutes));
  const [autoDeleteEnabled, setAutoDeleteEnabled] = useState(Boolean(autoDeleteDays && autoDeleteDays > 0));
  const [autoDeleteDaysDraft, setAutoDeleteDaysDraft] = useState(
    autoDeleteDays && autoDeleteDays > 0 ? String(autoDeleteDays) : '30'
  );
  const [newTitle, setNewTitle] = useState('');
  const [newWidth, setNewWidth] = useState(1280);
  const [newHeight, setNewHeight] = useState(720);
  const [newPinned, setNewPinned] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    setRefreshDraft(String(coverRefreshMinutes));
  }, [coverRefreshMinutes]);

  useEffect(() => {
    setAutoDeleteEnabled(Boolean(autoDeleteDays && autoDeleteDays > 0));
    if (autoDeleteDays && autoDeleteDays > 0) {
      setAutoDeleteDaysDraft(String(autoDeleteDays));
    }
  }, [autoDeleteDays]);

  const loadUsers = async () => {
    if (!isOwner) return;
    const res = await fetch('/api/admin/users');
    if (res.ok) {
      const data = await res.json();
      setUsersList(data.users || []);
    }
  };

  useEffect(() => {
    if (open && isOwner) {
      loadUsers();
    }
    setErr('');
    setMsg('');
  }, [open, isOwner]);

  if (!open || !user || (user.role !== 'moderator' && user.role !== 'owner')) return null;

  const togglePin = async (board: BoardSummary) => {
    setErr('');
    const res = await fetch(`/api/boards/${encodeURIComponent(board.id)}/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned: !board.pinned }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to update pin');
      return;
    }
    onRefreshBoards();
  };

  const toggleLock = async (board: BoardSummary) => {
    setErr('');
    const res = await fetch(`/api/boards/${encodeURIComponent(board.id)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locked: !board.locked }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to update board lock');
      return;
    }
    onRefreshBoards();
  };

  const deleteBoard = async (board: BoardSummary) => {
    setErr('');
    const res = await fetch(`/api/boards/${encodeURIComponent(board.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to delete art jam');
      return;
    }
    onRefreshBoards();
  };

  const createJam = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const res = await fetch('/api/boards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newTitle.trim() || 'Art Jam',
        width: Number(newWidth) || 1280,
        height: Number(newHeight) || 720,
        pinned: newPinned,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to create art jam');
      return;
    }
    setNewTitle('');
    setMsg(`Created "${data.board.title}"`);
    onRefreshBoards();
  };

  const submitAdminRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const res = await fetch('/api/admin/admins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: adminUser.trim(),
        password: adminPass || undefined,
        role: adminRole,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to update admin');
      return;
    }
    setAdminUser('');
    setAdminPass('');
    setMsg(`Updated @${data.user.username} as ${data.user.role}`);
    loadUsers();
  };

  const saveRefreshInterval = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coverRefreshMinutes: Number(refreshDraft) }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to update cover refresh interval');
      return;
    }
    onUpdateRefreshMinutes(data.coverRefreshMinutes);
    setMsg(`Home cover refresh interval set to ${data.coverRefreshMinutes} minute(s)`);
  };

  const saveAutoDeletePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const payload = {
      autoDeleteDays: autoDeleteEnabled ? Number(autoDeleteDaysDraft) : null,
    };
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to update auto-delete setting');
      return;
    }
    onUpdateAutoDeleteDays(data.autoDeleteDays ?? null);
    onRefreshBoards();
    setMsg(
      data.autoDeleteDays == null
        ? 'Automatic deletion of old boards is disabled.'
        : `Boards older than ${data.autoDeleteDays} day(s) will be removed (${data.deletedCount || 0} deleted now).`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
    >
      <div className="max-h-[90vh] w-full max-w-[680px] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--panel)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {isOwner ? (
              <ShieldCheck size={20} className="text-[var(--ice)]" />
            ) : (
              <ShieldAlert size={20} className="text-[var(--amber)]" />
            )}
            <div>
              <h3 id="admin-panel-title" className="text-lg font-bold text-[var(--text)]">
                Admin Console ({isOwner ? 'Owner' : 'Moderator'})
              </h3>
              <p className="text-xs text-[var(--muted)]">
                {isOwner
                  ? 'Full access: manage art jams, pin boards, add admins, and configure cover refresh.'
                  : 'Moderator access: add, delete, and pin/unpin art jams.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin console"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X size={16} />
          </button>
        </div>

        {(err || msg) && (
          <div
            className={`mb-4 rounded-lg border px-3 py-2 text-xs font-medium ${
              err
                ? 'border-[var(--danger)]/40 bg-red-500/10 text-[var(--danger)]'
                : 'border-[var(--emerald)]/40 bg-emerald-500/10 text-[var(--emerald)]'
            }`}
          >
            {err || msg}
          </div>
        )}

        {/* Create Art Jam */}
        <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            <Plus size={14} /> Add Art Jam
          </h4>
          <form onSubmit={createJam} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Art jam title..."
              className="min-w-[160px] flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text)]"
            />
            <input
              type="number"
              min={64}
              max={4096}
              value={newWidth}
              onChange={(e) => setNewWidth(Number(e.target.value))}
              aria-label="Width"
              className="w-20 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1.5 font-mono text-xs text-[var(--text)]"
            />
            <span className="text-xs text-[var(--muted)]">×</span>
            <input
              type="number"
              min={64}
              max={4096}
              value={newHeight}
              onChange={(e) => setNewHeight(Number(e.target.value))}
              aria-label="Height"
              className="w-20 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1.5 font-mono text-xs text-[var(--text)]"
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <input
                type="checkbox"
                checked={newPinned}
                onChange={(e) => setNewPinned(e.target.checked)}
              />
              Pin
            </label>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Add Jam
            </button>
          </form>
        </div>

        {/* Manage Art Jams */}
        <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            Art Jams ({boards.length})
          </h4>
          {boards.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">No real art jams exist yet.</p>
          ) : (
            <div className="space-y-2">
              {boards.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate text-xs font-semibold text-[var(--text)]">
                      {b.pinned && <Pin size={12} className="shrink-0 text-[var(--ice)]" />}
                      {b.locked && <Lock size={12} className="shrink-0 text-[var(--danger)]" />}
                      {b.isPrivate && <Lock size={12} className="shrink-0 text-[var(--amber)]" />}
                      <span className="truncate">{b.title}</span>
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {b.width}×{b.height} · {b.liveUsers} live
                      {b.locked ? ' · Locked' : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => togglePin(b)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                        b.pinned
                          ? 'border-[var(--ice)] bg-[var(--accent-soft)] text-[var(--text)]'
                          : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <Pin size={11} /> {b.pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLock(b)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                        b.locked
                          ? 'border-[var(--amber)] bg-amber-500/15 text-[var(--amber)]'
                          : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {b.locked ? <Unlock size={11} /> : <Lock size={11} />}
                      {b.locked ? 'Unlock' : 'Lock'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBoard(b)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-[11px] font-semibold text-[var(--danger)] hover:border-[var(--danger)]"
                    >
                      <Trash2 size={11} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Owner-Only Controls */}
        {isOwner && (
          <>
            <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                <RefreshCw size={13} /> Home Cover Refresh Interval
              </h4>
              <form onSubmit={saveRefreshInterval} className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[var(--muted)]">Refresh each art jam cover every</span>
                <input
                  type="number"
                  step="any"
                  min="0.05"
                  max="1440"
                  value={refreshDraft}
                  onChange={(e) => setRefreshDraft(e.target.value)}
                  aria-label="Cover refresh minutes"
                  className="w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--text)]"
                />
                <span className="text-xs text-[var(--muted)]">minutes</span>
                <button
                  type="submit"
                  className="ml-auto rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  Save Interval
                </button>
              </form>
            </div>

            <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                <Trash2 size={13} /> Auto-Delete Old Boards
              </h4>
              <form onSubmit={saveAutoDeletePolicy} className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text)]">
                  <input
                    type="checkbox"
                    checked={autoDeleteEnabled}
                    onChange={(e) => setAutoDeleteEnabled(e.target.checked)}
                    aria-label="Enable auto-delete old boards"
                  />
                  <span>Delete boards older than</span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  max="36500"
                  disabled={!autoDeleteEnabled}
                  value={autoDeleteDaysDraft}
                  onChange={(e) => setAutoDeleteDaysDraft(e.target.value)}
                  aria-label="Auto-delete days"
                  className="w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--text)] disabled:opacity-50"
                />
                <span className="text-xs text-[var(--muted)]">
                  days {autoDeleteEnabled ? '' : '(currently disabled)'}
                </span>
                <button
                  type="submit"
                  className="ml-auto rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  Save Policy
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                <UserPlus size={13} /> Manage Admins
              </h4>
              <form onSubmit={submitAdminRole} className="mb-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  placeholder="Username (existing or new)"
                  className="min-w-[140px] flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text)]"
                />
                <input
                  type="password"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  placeholder="Password (if new user)"
                  className="min-w-[140px] flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text)]"
                />
                <select
                  value={adminRole}
                  onChange={(e) => setAdminRole(e.target.value as UserRole)}
                  aria-label="Admin role"
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--text)]"
                >
                  <option value="moderator">Moderator (add/delete/pin)</option>
                  <option value="owner">Owner (full access)</option>
                  <option value="user">Demote to User</option>
                </select>
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  Save Role
                </button>
              </form>

              <div className="space-y-1.5">
                {usersList.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs"
                  >
                    <span className="font-medium text-[var(--text)]">@{u.username}</span>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--ice)]">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export interface ParsedGlacierImport {
  title?: string;
  width?: number;
  height?: number;
  layers?: Array<{ owner_id?: string | null; owner_name?: string | null }>;
  [key: string]: unknown;
}

export const ImportGlacierModal: React.FC<{
  open: boolean;
  boardData: ParsedGlacierImport | null;
  fileName: string;
  user: AccountUser | null;
  onClose: () => void;
  onImported: (boardId: string) => void;
}> = ({ open, boardData, fileName, user, onClose, onImported }) => {
  const [titleDraft, setTitleDraft] = useState('');
  const [keepLayerOwners, setKeepLayerOwners] = useState(true);
  const [isPrivate, setIsPrivate] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && boardData) {
      setTitleDraft(String(boardData.title || fileName.replace(/\.glacier$/i, '') || 'Imported Board'));
      setKeepLayerOwners(true);
      setIsPrivate(false);
      setErr('');
    }
  }, [open, boardData, fileName]);

  if (!open || !boardData) return null;

  const layers = Array.isArray(boardData.layers) ? boardData.layers : [];
  const ownedCount = layers.filter((l) => Boolean(l?.owner_id || l?.owner_name)).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const res = await fetch('/api/boards/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardData,
          keepLayerOwners,
          title: titleDraft.trim() || 'Imported Board',
          isPrivate: Boolean(user && isPrivate),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || 'Import failed');
        return;
      }
      onImported(data.board.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-glacier-title"
    >
      <div className="w-full max-w-[460px] rounded-2xl border border-[var(--border-strong)] bg-[var(--panel)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileUp size={18} className="text-[var(--ice)]" />
            <h3 id="import-glacier-title" className="text-lg font-bold text-[var(--text)]">
              Import Glacier Board
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-xs text-[var(--muted)]">
          <div className="font-semibold text-[var(--text)]">{fileName}</div>
          <div className="mt-1">
            {boardData.width || 1280}×{boardData.height || 720} · {layers.length}{' '}
            {layers.length === 1 ? 'layer' : 'layers'} ({ownedCount} with owner)
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="import-title" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Board title
            </label>
            <input
              id="import-title"
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--text)]">
              Layer ownership on imported layers
            </div>
            <label
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                keepLayerOwners
                  ? 'border-[var(--ice)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-[var(--card)]'
              }`}
            >
              <input
                type="radio"
                name="layer-owner-mode"
                checked={keepLayerOwners}
                onChange={() => setKeepLayerOwners(true)}
                className="mt-0.5"
              />
              <div>
                <div className="font-semibold text-[var(--text)]">Keep original layer owners</div>
                <div className="text-[11px] text-[var(--muted)]">
                  Preserve layer owner names and IDs saved inside the file.
                </div>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                !keepLayerOwners
                  ? 'border-[var(--ice)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-[var(--card)]'
              }`}
            >
              <input
                type="radio"
                name="layer-owner-mode"
                checked={!keepLayerOwners}
                onChange={() => setKeepLayerOwners(false)}
                className="mt-0.5"
              />
              <div>
                <div className="font-semibold text-[var(--text)]">
                  Remove all layer owners (without owner)
                </div>
                <div className="text-[11px] text-[var(--muted)]">
                  Strip ownership metadata so every imported layer is open to edit.
                </div>
              </div>
            </label>
          </div>

          {user && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text)]">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
              />
              <Lock size={13} />
              <span>Import as private board</span>
            </label>
          )}

          {err && <div className="text-xs text-[var(--danger)]">{err}</div>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-xs font-semibold text-[var(--text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {busy ? 'Importing...' : 'Import Board'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
