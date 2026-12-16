import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, BarChart3, Bell, Clock, Copy, Link2, Monitor, Plus, RefreshCw, RotateCcw, Sliders, Trash2, UserCheck, Volume2, Youtube } from 'lucide-react';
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
  const [videoLimit, setVideoLimit] = useState(100);
  const [reelLimit, setReelLimit] = useState(30);
  const [dailySpendList, setDailySpendList] = useState([]);
  const [selectedSpendDate, setSelectedSpendDate] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedVideoLimit = Number(localStorage.getItem('eduloop_video_limit'));
    const savedReelLimit = Number(localStorage.getItem('eduloop_reel_limit'));
    if (savedVideoLimit > 0) setVideoLimit(savedVideoLimit);
    if (savedReelLimit > 0) setReelLimit(savedReelLimit);

    const days = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith('eduloop_time_spent_')) {
        const date = key.replace('eduloop_time_spent_', '');
        const totalSeconds = parseInt(localStorage.getItem(key) || '0', 10) || 0;
        let hourly = {};
        try {
          hourly = JSON.parse(localStorage.getItem(`eduloop_hourly_spent_${date}`) || '{}');
        } catch {
          hourly = {};
        }
        days.push({ date, totalSeconds, hourly });
      }
    }
    days.sort((a, b) => b.date.localeCompare(a.date));
    setDailySpendList(days);
    if (days.length > 0) {
      setSelectedSpendDate(days[0].date);
    }
  }, [elapsedSeconds]);

  const handleSaveLimits = (e) => {
    e.preventDefault();
    const vLimit = Math.max(1, Math.min(500, Number(videoLimit) || 100));
    const rLimit = Math.max(1, Math.min(200, Number(reelLimit) || 30));
    setVideoLimit(vLimit);
    setReelLimit(rLimit);
    localStorage.setItem('eduloop_video_limit', String(vLimit));
    localStorage.setItem('eduloop_reel_limit', String(rLimit));
    setStatusMsg(`Feed limits saved: ${vLimit} videos, ${rLimit} reels.`);
  };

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

  const { data: watchHistory = [] } = useQuery({
    queryKey: ['watchHistory'],
    queryFn: async () => {
      const { data } = await api.get('/videos/history');
      return data.watchHistory || [];
    },
  });

  const clearHistoryMutation = useMutation({
    mutationFn: () => api.delete('/videos/history'),
    onSuccess: () => {
      queryClient.invalidateQueries(['watchHistory']);
      setStatusMsg('Watch history cleared.');
    },
    onError: (err) => setStatusMsg(err.response?.data?.message || 'Failed to clear history'),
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
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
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

        <div className="flex flex-col gap-6 lg:flex-row">
          <aside className="w-full shrink-0 lg:w-64">
            <nav className="flex gap-2 overflow-x-auto rounded-xl border border-skillflex-border bg-skillflex-surface p-2 lg:sticky lg:top-6 lg:flex-col">
              {[
                { id: 'overview', label: 'Analytics & History', icon: BarChart3 },
                { id: 'channels', label: 'YouTube Channels', icon: Youtube },
                { id: 'feed', label: 'Feed & Reminders', icon: Sliders },
                { id: 'access', label: 'Friend Access', icon: UserCheck },
                { id: 'devices', label: 'Devices', icon: Monitor },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-skillflex-accent text-white'
                        : 'text-gray-400 hover:bg-skillflex-bg hover:text-gray-200'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="min-w-0 flex-1">
        {activeTab === 'feed' && (
        <>
        {/* Feed Fetch Limits Control */}
        <form
          onSubmit={handleSaveLimits}
          className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border border-skillflex-border bg-skillflex-surface p-5"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-400">Videos Fetch Limit</label>
            <input
              type="number"
              min={1}
              max={500}
              value={videoLimit}
              onChange={(e) => setVideoLimit(e.target.value)}
              className="w-36 rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-400">Reels Fetch Limit</label>
            <input
              type="number"
              min={1}
              max={200}
              value={reelLimit}
              onChange={(e) => setReelLimit(e.target.value)}
              className="w-36 rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-sm text-white focus:border-skillflex-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-skillflex-accent px-4 py-2 text-sm font-medium text-white hover:bg-blue-600"
          >
            Save Fetch Limits
          </button>
        </form>
        </>
        )}

        {activeTab === 'overview' && (
        <>
        {/* 30-Day Watch History */}
        <section className="mb-8 rounded-xl border border-skillflex-border bg-skillflex-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">30-Day Watch History</h2>
              <p className="text-xs text-gray-400">
                Videos and Reels watched in the last 30 days ({watchHistory.length})
              </p>
            </div>
            {watchHistory.length > 0 && (
              <button
                type="button"
                onClick={() => clearHistoryMutation.mutate()}
                disabled={clearHistoryMutation.isPending}
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
              >
                {clearHistoryMutation.isPending ? 'Clearing...' : 'Clear History'}
              </button>
            )}
          </div>

          {watchHistory.length === 0 ? (
            <p className="text-xs text-gray-400">No videos or reels watched in the last 30 days.</p>
          ) : (
            <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {watchHistory.map((item) => (
                <div
                  key={`${item.videoId}-${item.watchedAt}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-skillflex-border bg-skillflex-bg p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-12 w-20 flex-shrink-0 rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-20 flex-shrink-0 items-center justify-center rounded bg-[#272727] text-xs text-gray-400">
                        {item.isShort ? 'Reel' : 'Video'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{item.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            item.isShort
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-blue-500/20 text-blue-300'
                          }`}
                        >
                          {item.isShort ? 'Reel' : 'Video'}
                        </span>
                        {item.channelTitle && <span>{item.channelTitle}</span>}
                        <span>• {new Date(item.watchedAt).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Spend Time Analytics (Daily & Hourly) */}
        <section className="mb-8 rounded-xl border border-skillflex-border bg-skillflex-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">Spend Time Analytics</h2>
              <p className="text-xs text-gray-400">
                Daily usage and hourly breakdown (minutes spent per hour)
              </p>
            </div>
            <span className="rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-1 text-xs font-medium text-blue-300">
              Today: {formatDuration(elapsedSeconds)}
            </span>
          </div>

          {dailySpendList.length === 0 ? (
            <p className="text-xs text-gray-400">No usage time recorded yet.</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {/* Daily List */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Daily Summary
                </p>
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {dailySpendList.map((day) => {
                    const isSelected = day.date === selectedSpendDate;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => setSelectedSpendDate(day.date)}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                          isSelected
                            ? 'border-skillflex-accent bg-skillflex-accent/15 text-white'
                            : 'border-skillflex-border bg-skillflex-bg text-gray-300 hover:border-gray-500'
                        }`}
                      >
                        <span className="font-medium">{day.date}</span>
                        <span className="text-xs font-semibold text-blue-300">
                          {formatDuration(day.totalSeconds)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hourly Breakdown */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Hourly Breakdown ({selectedSpendDate})
                </p>
                {(() => {
                  const activeDay = dailySpendList.find((d) => d.date === selectedSpendDate);
                  const entries = Object.entries(activeDay?.hourly || {})
                    .filter(([, secs]) => secs > 0)
                    .sort(([a], [b]) => a.localeCompare(b));

                  if (entries.length === 0) {
                    return (
                      <p className="rounded-lg border border-skillflex-border bg-skillflex-bg p-4 text-xs text-gray-400">
                        No hourly breakdown recorded for this date yet.
                      </p>
                    );
                  }

                  return (
                    <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                      {entries.map(([hour, secs]) => {
                        const hNum = parseInt(hour, 10);
                        const label = `${String(hNum).padStart(2, '0')}:00 - ${String(
                          (hNum + 1) % 24
                        ).padStart(2, '0')}:00`;
                        const mins = (secs / 60).toFixed(1);
                        const pct = Math.min(100, Math.round((secs / 3600) * 100));
                        return (
                          <div
                            key={hour}
                            className="rounded-lg border border-skillflex-border bg-skillflex-bg p-2.5"
                          >
                            <div className="mb-1 flex items-center justify-between text-xs">
                              <span className="font-medium text-gray-200">{label}</span>
                              <span className="font-semibold text-blue-300">
                                {mins} min ({formatDuration(secs)})
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#272727]">
                              <div
                                className="h-full rounded-full bg-skillflex-accent"
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </section>
        </>
        )}

        {activeTab === 'channels' && (
        <>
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
        </>
        )}

        {activeTab === 'feed' && (
        <div className="overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-surface">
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
        )}

        {activeTab === 'access' && (
        <div className="overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-surface">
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
        )}

        {activeTab === 'devices' && (
        <div className="overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-surface">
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
        )}

        {activeTab === 'channels' && (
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
        )}
          </main>
        </div>
      </div>
    </div>
  );
}
