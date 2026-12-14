import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Bell, Clock, RotateCcw, X } from 'lucide-react';
import api from '../utils/api';

const DEFAULT_SETTINGS = {
  enabled: false,
  dailyLimitMinutes: 30,
  message: "Time's up! Take a break and review what you learned.",
  soundEnabled: true,
};

const SETTINGS_STORAGE_KEY = 'eduloop_reminder_settings';

function getTodayKey() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `eduloop_time_spent_${yyyy}-${mm}-${dd}`;
}

function getDismissedKey() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `eduloop_reminder_dismissed_${yyyy}-${mm}-${dd}`;
}

function playReminderChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

export function formatDuration(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

const ReminderContext = createContext(null);

export function ReminderProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [snoozeUntilSeconds, setSnoozeUntilSeconds] = useState(null);
  const [dismissedToday, setDismissedToday] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const hasPlayedSoundRef = useRef(false);

  // Load initial settings & today's elapsed time
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
      }
      const savedTime = parseInt(localStorage.getItem(getTodayKey()) || '0', 10);
      if (!Number.isNaN(savedTime)) {
        setElapsedSeconds(savedTime);
      }
      if (localStorage.getItem(getDismissedKey()) === 'true') {
        setDismissedToday(true);
      }
    } catch {
      // ignore storage errors
    }

    // If logged in, fetch user's saved reminder settings from backend
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      api
        .get('/auth/me')
        .then(({ data }) => {
          if (data?.user?.reminderSettings) {
            const merged = { ...DEFAULT_SETTINGS, ...data.user.reminderSettings };
            setSettings(merged);
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
          }
        })
        .catch(() => {
          // ignore if unauthenticated or offline
        });
    }
  }, []);

  // Active time tracker (ticks every second when tab is visible)
  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          try {
            localStorage.setItem(getTodayKey(), String(next));
            const now = new Date();
            const yyyy = now.getFullYear();
            const mm = String(now.getMonth() + 1).padStart(2, '0');
            const dd = String(now.getDate()).padStart(2, '0');
            const hh = String(now.getHours()).padStart(2, '0');
            const hourlyKey = `eduloop_hourly_spent_${yyyy}-${mm}-${dd}`;
            const hourlyData = JSON.parse(localStorage.getItem(hourlyKey) || '{}');
            hourlyData[hh] = (hourlyData[hh] || 0) + 1;
            localStorage.setItem(hourlyKey, JSON.stringify(hourlyData));
          } catch {
            // ignore
          }
          return next;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Check if reminder should trigger
  useEffect(() => {
    if (!settings.enabled || dismissedToday) {
      setShowModal(false);
      return;
    }

    const limitSeconds = (settings.dailyLimitMinutes || 30) * 60;
    const threshold = snoozeUntilSeconds !== null ? snoozeUntilSeconds : limitSeconds;

    if (elapsedSeconds >= threshold) {
      setShowModal(true);
      if (settings.soundEnabled && !hasPlayedSoundRef.current) {
        hasPlayedSoundRef.current = true;
        playReminderChime();
      }
    }
  }, [elapsedSeconds, settings, snoozeUntilSeconds, dismissedToday]);

  const updateSettings = useCallback(async (newSettings) => {
    const merged = { ...settings, ...newSettings };
    setSettings(merged);
    hasPlayedSoundRef.current = false;
    setSnoozeUntilSeconds(null);
    setDismissedToday(false);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
      localStorage.removeItem(getDismissedKey());
    } catch {
      // ignore
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      await api.put('/auth/reminder', merged);
    }
    return merged;
  }, [settings]);

  const resetTimer = useCallback(() => {
    setElapsedSeconds(0);
    setSnoozeUntilSeconds(null);
    setDismissedToday(false);
    setShowModal(false);
    hasPlayedSoundRef.current = false;
    try {
      localStorage.setItem(getTodayKey(), '0');
      localStorage.removeItem(getDismissedKey());
    } catch {
      // ignore
    }
  }, []);

  const handleSnooze = () => {
    setSnoozeUntilSeconds(elapsedSeconds + 5 * 60);
    setShowModal(false);
    hasPlayedSoundRef.current = false;
  };

  const handleDismissToday = () => {
    setDismissedToday(true);
    setShowModal(false);
    try {
      localStorage.setItem(getDismissedKey(), 'true');
    } catch {
      // ignore
    }
  };

  return (
    <ReminderContext.Provider
      value={{
        settings,
        elapsedSeconds,
        updateSettings,
        resetTimer,
      }}
    >
      {children}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-skillflex-border bg-skillflex-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-skillflex-accent/15 text-skillflex-accent">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Study Time Reminder</h3>
                  <p className="text-xs text-gray-400">
                    Goal: {settings.dailyLimitMinutes} min • Spent: {formatDuration(elapsedSeconds)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissToday}
                className="rounded-lg p-1 text-gray-400 hover:bg-white/5 hover:text-white"
                aria-label="Close reminder"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-6 rounded-xl border border-skillflex-border bg-skillflex-bg/60 p-4 text-sm text-gray-200">
              {settings.message || DEFAULT_SETTINGS.message}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSnooze}
                  className="flex items-center gap-1.5 rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-xs font-medium text-gray-200 hover:border-gray-500"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Snooze 5m
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  className="flex items-center gap-1.5 rounded-lg border border-skillflex-border bg-skillflex-bg px-3 py-2 text-xs font-medium text-gray-200 hover:border-gray-500"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-gray-400 hover:text-white"
                >
                  Customize
                </Link>
                <button
                  type="button"
                  onClick={handleDismissToday}
                  className="rounded-lg bg-skillflex-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  Dismiss Today
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ReminderContext.Provider>
  );
}

export function useReminder() {
  const ctx = useContext(ReminderContext);
  if (!ctx) {
    throw new Error('useReminder must be used within a ReminderProvider');
  }
  return ctx;
}
