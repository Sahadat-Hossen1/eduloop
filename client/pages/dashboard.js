import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, RefreshCw, Trash2 } from 'lucide-react';
import api from '../utils/api';

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [youtubeChannelId, setYoutubeChannelId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Tech Stack');
  const [statusMsg, setStatusMsg] = useState('');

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
            <h1 className="text-xl font-bold text-white">SkillFlex Admin Dashboard</h1>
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
