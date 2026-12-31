import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { LocaleStrings } from '../utils/i18n';

export const YOUTUBE_VIDEO_ID = 'nCmDzOaArkc';
export const YOUTUBE_WATCH_URL = `https://www.youtube.com/watch?v=${YOUTUBE_VIDEO_ID}`;

type PlayerStatus = 'loading' | 'ready' | 'playing' | 'paused' | 'error';

interface YouTubePlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getVideoData: () => { title?: string; video_id?: string };
  destroy: () => void;
}

interface YouTubeNamespace {
  Player: new (
    element: HTMLElement | string,
    config: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YouTubePlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YouTubePlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YouTubePlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YouTubeNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YouTubeNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YouTubeNamespace>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    const timeoutId = window.setTimeout(() => {
      reject(new Error('YouTube API timed out'));
    }, 10000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      prevReady?.();
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube API did not expose YT.Player'));
      }
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface YouTubeMusicPlayerProps {
  strings: LocaleStrings;
  boostIntensity?: boolean;
  onMusicStateChange?: (isPlaying: boolean) => void;
}

export function YouTubeMusicPlayer({
  strings,
  boostIntensity = false,
  onMusicStateChange,
}: YouTubeMusicPlayerProps) {
  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [trackTitle, setTrackTitle] = useState<string>('');
  const [volume, setVolume] = useState<number>(65);
  const [muted, setMuted] = useState<boolean>(false);
  const [showVideo, setShowVideo] = useState<boolean>(false);
  const [collapsed, setCollapsed] = useState<boolean>(false);

  const iframeHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const userWantsPlayRef = useRef<boolean>(false);
  const volumeRef = useRef<number>(volume);
  const mutedRef = useRef<boolean>(muted);
  const onMusicStateChangeRef = useRef(onMusicStateChange);

  volumeRef.current = volume;
  mutedRef.current = muted;
  onMusicStateChangeRef.current = onMusicStateChange;

  useEffect(() => {
    let cancelled = false;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !iframeHostRef.current || playerRef.current) return;

        const targetEl = document.createElement('div');
        iframeHostRef.current.appendChild(targetEl);

        playerRef.current = new YT.Player(targetEl, {
          videoId: YOUTUBE_VIDEO_ID,
          width: '240',
          height: '135',
          playerVars: {
            autoplay: 0,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              ev.target.setVolume(volumeRef.current);
              if (mutedRef.current) {
                ev.target.mute();
              } else {
                ev.target.unMute();
              }
              const data = ev.target.getVideoData?.();
              if (data?.title) {
                setTrackTitle(data.title);
              }
              setStatus('ready');
              if (userWantsPlayRef.current) {
                ev.target.playVideo();
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const data = ev.target.getVideoData?.();
              if (data?.title) {
                setTrackTitle(data.title);
              }
              if (ev.data === YT.PlayerState.PLAYING) {
                setStatus('playing');
                onMusicStateChangeRef.current?.(true);
              } else if (ev.data === YT.PlayerState.PAUSED) {
                setStatus('paused');
                onMusicStateChangeRef.current?.(false);
              } else if (ev.data === YT.PlayerState.ENDED) {
                if (userWantsPlayRef.current) {
                  ev.target.playVideo();
                } else {
                  setStatus('paused');
                  onMusicStateChangeRef.current?.(false);
                }
              }
            },
            onError: () => {
              if (cancelled) return;
              setStatus('error');
              onMusicStateChangeRef.current?.(false);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null;
      }
      if (iframeHostRef.current) {
        iframeHostRef.current.innerHTML = '';
      }
    };
  }, []);

  // Apply volume & subtle final-10 intensity boost smoothly without restarting playback
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const effectiveVol = boostIntensity && !muted ? Math.min(100, volume + 18) : volume;
    try {
      player.setVolume(effectiveVol);
      if (muted || effectiveVol === 0) {
        player.mute();
      } else {
        player.unMute();
      }
    } catch {
      // Ignore if player not yet ready
    }
  }, [volume, muted, boostIntensity]);

  const handleTogglePlay = () => {
    const player = playerRef.current;
    if (status === 'error') {
      // Allow opening official video manually if embed blocked
      window.open(YOUTUBE_WATCH_URL, '_blank', 'noopener,noreferrer');
      return;
    }
    if (status === 'playing') {
      userWantsPlayRef.current = false;
      player?.pauseVideo();
      setStatus('paused');
      onMusicStateChange?.(false);
    } else {
      userWantsPlayRef.current = true;
      setShowVideo(true);
      if (player) {
        player.setVolume(volume);
        if (!muted) player.unMute();
        player.playVideo();
      }
    }
  };

  const handleToggleMute = () => {
    setMuted((prev) => !prev);
  };

  const isPlaying = status === 'playing';
  const statusLabel =
    status === 'playing'
      ? strings.musicStatusPlaying
      : status === 'paused'
        ? strings.musicStatusPaused
        : status === 'ready'
          ? strings.musicStatusReady
          : status === 'error'
            ? strings.musicStatusError
            : strings.musicStatusLoading;

  const displayTitle = trackTitle || strings.musicFallbackTrack;

  return (
    <aside
      aria-label={strings.musicTitle}
      data-testid="music-player"
      data-status={status}
      className="luxury-panel safe-music-dock landscape-music-bar fixed z-30 mx-auto max-w-sm rounded-2xl px-3.5 py-2.5 sm:mx-0 sm:w-[276px] sm:px-4 sm:py-3"
    >
      {/* Top compact row: equalizer + title + status + collapse */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? strings.musicPause : strings.musicPlay}
          className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c76b] ${
            isPlaying
              ? 'bg-gradient-to-b from-[#fae09b] to-[#cf932a] text-[#120d04]'
              : 'border border-[#f5c76b]/45 bg-[#2a1f4a] text-[#fce7ad] hover:border-[#f5c76b]'
          }`}
        >
          {isPlaying ? (
            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="flex h-3 items-end gap-[2px] shrink-0"
            >
              <span
                className={`w-[2.5px] rounded-full bg-[#f6d077] ${
                  isPlaying ? 'eq-bar h-3' : 'h-1 opacity-45'
                }`}
              />
              <span
                className={`w-[2.5px] rounded-full bg-[#c4b5fd] ${
                  isPlaying ? 'eq-bar eq-bar-2 h-3' : 'h-2 opacity-45'
                }`}
              />
              <span
                className={`w-[2.5px] rounded-full bg-[#f6d077] ${
                  isPlaying ? 'eq-bar eq-bar-3 h-3' : 'h-1.5 opacity-45'
                }`}
              />
            </span>
            <p
              className="truncate text-xs font-semibold text-[#fff7e2]"
              title={displayTitle}
            >
              {displayTitle}
            </p>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#c7c2d6]">
            <span className={isPlaying ? 'font-semibold text-[#f6d077]' : 'text-[#9e98b0]'}>
              {isPlaying ? strings.musicOn : strings.musicOff}
            </span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span className="truncate">{statusLabel}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand music controls' : 'Minimize music controls'}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#cfc9de] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#f5c76b]"
        >
          {collapsed ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Independent volume & mute controls */}
      {!collapsed && (
        <div className="mt-2.5 flex items-center gap-2 border-t border-white/10 pt-2.5">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? strings.musicUnmute : strings.musicMute}
            aria-pressed={muted}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#e4dff0] transition-colors hover:bg-white/10 hover:text-[#f6d077] focus-visible:outline-2 focus-visible:outline-[#f5c76b]"
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const next = Number(e.target.value);
              setVolume(next);
              if (next > 0 && muted) setMuted(false);
            }}
            aria-label={strings.musicVolume}
            className="gold-slider min-w-0 flex-1"
          />

          <span className="w-8 text-right font-mono text-[11px] text-[#e7d6ad] tabular-nums">
            {muted ? '0%' : `${volume}%`}
          </span>

          <button
            type="button"
            onClick={() => setShowVideo((v) => !v)}
            className="cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#c4b5fd] transition-colors hover:bg-white/10 hover:text-[#fff3d1] whitespace-nowrap shrink-0"
          >
            {showVideo ? strings.musicCollapse : strings.musicExpand}
          </button>
        </div>
      )}

      {/* Persistent official YouTube IFrame Player host (never unmounted so playback stays continuous) */}
      <div
        className={`overflow-hidden rounded-xl transition-all duration-200 ${
          showVideo && !collapsed
            ? 'mt-2.5 h-[135px] w-full opacity-100 ring-1 ring-white/10'
            : 'pointer-events-none h-0 w-0 opacity-0'
        }`}
      >
        <div
          ref={iframeHostRef}
          className="h-[135px] w-[240px] [&_iframe]:h-[135px] [&_iframe]:w-full"
        />
      </div>
    </aside>
  );
}
