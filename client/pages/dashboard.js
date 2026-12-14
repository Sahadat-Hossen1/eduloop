import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bell, Clock, Copy, Link2, Monitor, Plus, RefreshCw, RotateCcw, Trash2, UserCheck, Volume2 } from 'lucide-react';
import api from '../utils/api';
import { formatDuration, useReminder } from '../components/ReminderProvider';

export default function Dashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { settings: reminderSettings, elapsedSeconds, updateSettings, resetTimer } = useReminder();
  const [youtubeChannelId, setYoutubeChannelId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Tech Stack');
  const [statusMsg, setStatusMsg] = useState('');

  // Redirect non-admin / guest pass users away from dashboard
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('skillflex_token') : null;
    if (!token) {
      router.replace('/');
    }
  }, [router]);

  // Friend Access Pass state
  const [passLabel, setPassLabel] = useState('');
  const [passAmount, setPassAmount] = useState(60);
  const [passUnit, setPassUnit] = useState('minutes'); // minutes | hours | days
  const [copiedPassId, setCopiedPassId] = useState(null);

  const { data: passes = [] } = useQuery({
    queryKey: ['accessPasses'],
    queryFn: async () => {
      const { data } = await api.get('/access/passes');
      return data.passes;
    },
  });

  const { data: devices = [] } = useQuery({
    queryKey: ['devices'],
    queryFn: async () => {
      const { data } = await api.get('/auth/devices');
      return data.devices;
    },
  });

  const revokeDeviceMutation = useMutation({
    mutationFn: (id) => api.delete(`/auth/devices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['devices']);
      setStatusMsg('Device logged out.');
    },
    onError: (err) => setStatusMsg(err.response?.data?.message || 'Failed to log out device'),
  });

  const revokeOtherDevicesMutation = useMutation({
    mutationFn: () => api.delete('/auth/devices'),
    onSuccess: () => {
      queryClient.invalidateQueries(['devices']);
      setStatusMsg('All other devices logged out.');
    },
    onError: (err) => setStatusMsg(err.response?.data?.message || 'Failed to log out other devices'),
  });

  const createPassMutation = useMutation({
    mutationFn: (payload) => api.post('/access/passes', payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['accessPasses']);
      setPassLabel('');
      setStatusMsg('Friend access link generated.');
    },
    onError: (err) => setStatusMsg(err.response?.data?.message || 'Failed to generate access link'),
  });

  const revokePassMutation = useMutation({
    mutationFn: (id) => api.delete(`/access/passes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['accessPasses']);
      setStatusMsg('Friend access revoked.');
    },
    onError: (err) => setStatusMsg(err.response?.data?.message || 'Failed to revoke access'),
  });

  const handleCreatePass = (e) => {
    e.preventDefault();
    const multiplier = passUnit === 'days' ? 1440 : passUnit === 'hours' ? 60 : 1;
    const durationMinutes = Math.max(1, Math.min(43200, (Number(passAmount) || 1) * multiplier));
    createPassMutation.mutate({ label: passLabel, durationMinutes });
  };

  const handleCopyPassLink = (pass) => {
    const url = `${window.location.origin}/?pass=${pass.token}`;
    navigator.clipboard.writeText(url);
    setCopiedPassId(pass._id);
    setTimeout(() => setCopiedPassId(null), 2000);
  };

  const [reminderEnabled, setReminderEnabled] = useState(reminderSettings.enabled);
  const [dailyLimitMinutes, setDailyLimitMinutes] = useState(reminderSettings.dailyLimitMinutes);
  const [reminderMessage, setReminderMessage] = useState(reminderSettings.message);
  const [soundEnabled, setSoundEnabled] = useState(reminderSettings.soundEnabled);
  const [savingReminder, setSavingReminder] = useState(false);

  useEffect(() => {
    setReminderEnabled(reminderSettings.enabled);
    setDailyLimitMinutes(reminderSettings.dailyLimitMinutes);
    setReminderMessage(reminderSettings.message);
    setSoundEnabled(reminderSettings.soundEnabled);
  }, [reminderSettings]);

  const handleSaveReminder = async (e) => {
    e.preventDefault();
    setSavingReminder(true);
    try {
      await updateSettings({
        enabled: reminderEnabled,
        dailyLimitMinutes: Math.max(1, Math.min(1440, Number(dailyLimitMinutes) || 30)),
        message: reminderMessage.trim() || "Time's up! Take a break and review what you learned.",
        soundEnabled,
      });
      setStatusMsg('Reminder settings saved.');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Failed to save reminder settings');
    } finally {
      setSavingReminder(false);
    }
  };

  const { data: channels = [], isLoading } = useQuery({
    queryKey: ['channels'],
    queryFn: async () => {
      const { data } = await api.get('/youtube/channels');
      return data.channels;
    },
  });

  const { data: cachedChannels = [], isLoading: cachedLoading } = useQuery({
    queryKey: ['cachedChannels'],
    queryFn: async () => {
      const { data } = await api.get('/youtube/cache/channels');
      return data.cachedChannels;
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload) => api.post('/youtube/channels', payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['channels']);
      setYoutubeChannelId('');
      setName('');
      setStatusMsg('Channel added successfully.');
    },
    onError: (err) => setStatusMsg(err.response?.data?.message || 'Failed to add channel'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/youtube/channels/${id}`),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['channels']);
      queryClient.invalidateQueries(['videos']);
      queryClient.invalidateQueries(['reels']);
      setStatusMsg(res.data?.message || 'Channel and its cached videos removed.');
    },
  });

  const clearCacheMutation = useMutation({
    mutationFn: (channelId) =>
      api.delete(channelId ? `/youtube/cache?channelId=${encodeURIComponent(channelId)}` : '/youtube/cache'),
    onSuccess: (res) => {
      queryClient.invalidateQueries(['cachedChannels']);
      queryClient.invalidateQueries(['videos']);
      queryClient.invalidateQueries(['reels']);
      setStatusMsg(res.data?.message || `Cleared ${res.data?.deletedVideosCount ?? 0} cached videos.`);
    },
    onError: (err) => setStatusMsg(err.response?.data?.message || 'Failed to clear cache'),
  });

  const syncMutation = useMutation({
    mutationFn: () => api.post('/youtube/sync'),
    onSuccess: (res) => {
      setStatusMsg(`Synced ${res.data.total} videos across ${res.data.channels} channels.`);
    },
    onError: (err) => setStatusMsg(err.response?.data?.message || 'Sync failed'),
  });

  const handleAdd = (e) => {
    e.preventDefault();
    addMutation.mutate({ youtubeChannelId, name, category });
  };

  return (
    <div className="min-h-screen bg-skillflex-bg text-gray-100">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-skillflex-border bg-skillflex-surface p-2 text-gray-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-xl font-bold text-white">EduLoop Admin Dashboard</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => clearCacheMutation.mutate(undefined)}
              disabled={clearCacheMutation.isPending}
              className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {clearCacheMutation.isPending ? 'Clearing...' : 'Clear All Cache'}
            </button>

            <button
              type="button"
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
              className="flex items-center gap-2 rounded-lg bg-skillflex-accent px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
              {syncMutation.isPending ? 'Syncing...' : 'Sync YouTube Now'}
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="mb-6 rounded-xl border border-skillflex-border bg-skillflex-surface px-4 py-3 text-sm text-blue-300">
            {statusMsg}
          </div>
        )}

        <form
          onSubmit={handleAdd}
          className="mb-8 grid gap-3 rounded-xl border border-skillflex-border bg-skillflex-surface p-5 sm:grid-cols-4"
        >
          <input
            type="text"
            placeholder="YouTube Channel ID (UC...)"
            value={youtubeChannelId}
            onChange={(e) => setYoutubeChannelId(e.target.value)}
            required
            className="rounded-lg border border-skillflex-border bg-skillflex-card px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
          />
          <input
            type="text"
            placeholder="Channel Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="rounded-lg border border-skillflex-border bg-skillflex-card px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-skillflex-border bg-skillflex-card px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
          >
            <option value="Motivational">Motivational</option>
            <option value="Gov Job">Gov Job</option>
            <option value="Tech Stack">Tech Stack</option>
          </select>
          <button
            type="submit"
            disabled={addMutation.isPending}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-skillflex-accent px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
          >
            <Plus className="h-4 w-4" />
            Add Channel
          </button>
        </form>

        <div className="overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-surface">
          <div className="border-b border-skillflex-border px-5 py-3 text-sm font-semibold text-white">
            Configured YouTube Channels ({channels.length})
          </div>
          {isLoading ? (
            <div className="p-6 text-sm text-gray-400">Loading channels...</div>
          ) : channels.length === 0 ? (
            <div className="p-6 text-sm text-gray-400">No channels added yet.</div>
          ) : (
            <ul className="divide-y divide-skillflex-border">
              {channels.map((ch) => (
                <li key={ch._id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-medium text-white">{ch.name}</p>
                    <p className="text-xs text-gray-400">
                      {ch.youtubeChannelId} • {ch.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(ch._id)}
                    className="rounded-lg p-2 text-gray-400 hover:bg-skillflex-card hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-skillflex-border px-5 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Bell className="h-4 w-4 text-skillflex-accent" />
              Study Time Reminder
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Today: <strong className="text-gray-200">{formatDuration(elapsedSeconds)}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  resetTimer();
                  setStatusMsg("Today's study timer reset.");
                }}
                className="flex items-center gap-1 rounded-md border border-skillflex-border bg-skillflex-bg px-2.5 py-1 text-xs text-gray-300 hover:border-gray-500 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Timer
              </button>
            </div>
          </div>

          <form onSubmit={handleSaveReminder} className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-skillflex-border bg-skillflex-bg accent-skillflex-accent"
                />
                <span className="text-sm font-medium text-gray-200">
                  Enable custom time limit reminder
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-300">
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-skillflex-border bg-skillflex-bg accent-skillflex-accent"
                />
                <Volume2 className="h-3.5 w-3.5 text-gray-400" />
                Play sound alert
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-400">
                  Time Limit (minutes)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={dailyLimitMinutes}
                    onChange={(e) => setDailyLimitMinutes(e.target.value)}
                    className="w-24 rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
                  />
                  {[15, 30, 45, 60, 90].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDailyLimitMinutes(preset)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        Number(dailyLimitMinutes) === preset
                          ? 'border-skillflex-accent bg-skillflex-accent/20 text-white'
                          : 'border-skillflex-border bg-skillflex-bg text-gray-400 hover:text-white'
                      }`}
                    >
                      {preset}m
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-400">
                  Custom Reminder Message
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={reminderMessage}
                  onChange={(e) => setReminderMessage(e.target.value)}
                  placeholder="Time's up! Take a break and review what you learned."
                  className="w-full rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-skillflex-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingReminder}
                className="rounded-lg bg-skillflex-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {savingReminder ? 'Saving...' : 'Save Reminder Settings'}
              </button>
            </div>
          </form>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-surface">
          <div className="flex items-center gap-2 border-b border-skillflex-border px-5 py-3 text-sm font-semibold text-white">
            <UserCheck className="h-4 w-4 text-skillflex-accent" />
            Friend Access (Video &amp; Reel Only)
          </div>

          <form onSubmit={handleCreatePass} className="space-y-4 border-b border-skillflex-border p-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-400">
                  Friend Name / Label
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={passLabel}
                  onChange={(e) => setPassLabel(e.target.value)}
                  placeholder="e.g. Rahim - 7 Days"
                  className="w-full rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-skillflex-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-400">
                  Custom Duration
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={43200}
                    value={passAmount}
                    onChange={(e) => setPassAmount(e.target.value)}
                    className="w-24 rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
                  />
                  <select
                    value={passUnit}
                    onChange={(e) => setPassUnit(e.target.value)}
                    className="rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
                  >
                    <option value="minutes">Minutes</option>
                    <option value="hours">Hours</option>
                    <option value="days">Days</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col justify-end">
                <button
                  type="submit"
                  disabled={createPassMutation.isPending}
                  className="flex items-center justify-center gap-2 rounded-lg bg-skillflex-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  <Link2 className="h-4 w-4" />
                  {createPassMutation.isPending ? 'Generating...' : 'Generate Access Link'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-gray-400">Quick presets:</span>
              {[
                { label: '1 Hour', amount: 1, unit: 'hours' },
                { label: '24 Hours', amount: 24, unit: 'hours' },
                { label: '7 Days', amount: 7, unit: 'days' },
                { label: '30 Days', amount: 30, unit: 'days' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPassAmount(preset.amount);
                    setPassUnit(preset.unit);
                  }}
                  className="rounded-lg border border-skillflex-border bg-skillflex-bg px-2.5 py-1 text-gray-300 hover:border-skillflex-accent hover:text-white"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </form>

          {passes.length === 0 ? (
            <div className="p-5 text-sm text-gray-400">No friend access links generated yet.</div>
          ) : (
            <ul className="divide-y divide-skillflex-border">
              {passes.map((pass) => {
                const isExpired = new Date(pass.expiresAt) < new Date();
                const statusLabel = !pass.isActive ? 'Revoked' : isExpired ? 'Expired' : 'Active';
                return (
                  <li key={pass._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-white">{pass.label}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            statusLabel === 'Active'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-red-500/15 text-red-400'
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        Expires: {new Date(pass.expiresAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {statusLabel === 'Active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyPassLink(pass)}
                            className="flex items-center gap-1.5 rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-1.5 text-xs font-medium text-gray-200 hover:border-skillflex-accent"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedPassId === pass._id ? 'Copied!' : 'Copy Link'}
                          </button>
                          <button
                            type="button"
                            onClick={() => revokePassMutation.mutate(pass._id)}
                            disabled={revokePassMutation.isPending}
                            className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                          >
                            Revoke
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-skillflex-border px-5 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Monitor className="h-4 w-4 text-skillflex-accent" />
              Logged-in Devices ({devices.length})
            </div>
            {devices.length > 1 && (
              <button
                type="button"
                onClick={() => revokeOtherDevicesMutation.mutate()}
                disabled={revokeOtherDevicesMutation.isPending}
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
              >
                {revokeOtherDevicesMutation.isPending ? 'Logging out...' : 'Log Out Other Devices'}
              </button>
            )}
          </div>

          {devices.length === 0 ? (
            <div className="p-5 text-sm text-gray-400">No active device sessions recorded yet.</div>
          ) : (
            <ul className="divide-y divide-skillflex-border">
              {devices.map((dev) => (
                <li key={dev._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-white">{dev.deviceName}</p>
                      {dev.isCurrent && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">
                      {dev.ip ? `IP: ${dev.ip} • ` : ''}
                      Last active: {new Date(dev.lastActiveAt).toLocaleString()}
                    </p>
                  </div>

                  {!dev.isCurrent && (
                    <button
                      type="button"
                      onClick={() => revokeDeviceMutation.mutate(dev._id)}
                      disabled={revokeDeviceMutation.isPending}
                      className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      Log Out
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-surface">
          <div className="border-b border-skillflex-border px-5 py-3 text-sm font-semibold text-white">
            Cached Channels ({cachedChannels.length})
          </div>
          {cachedLoading ? (
            <div className="p-6 text-sm text-gray-400">Loading cached channels...</div>
          ) : cachedChannels.length === 0 ? (
            <div className="p-6 text-sm text-gray-400">No cached videos found.</div>
          ) : (
            <ul className="divide-y divide-skillflex-border">
              {cachedChannels.map((ch) => (
                <li key={ch.channelId} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-medium text-white">{ch.channelTitle || 'Unknown Channel'}</p>
                    <p className="text-xs text-gray-400">
                      {ch.channelId} • {ch.videoCount} cached videos
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => clearCacheMutation.mutate(ch.channelId)}
                    disabled={clearCacheMutation.isPending}
                    className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Cache
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
