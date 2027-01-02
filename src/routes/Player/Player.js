// Copyright (C) 2017-2023 Smart code 203358507

const { playbackWidth, readPreparation } = require('stremio/common/videoWidth');
const React = require('react');
const { useParams, useNavigate } = require('react-router');
const { useSearchParams } = require('react-router-dom');
const classnames = require('classnames');
const debounce = require('lodash.debounce');
const { useTranslation } = require('react-i18next');
const { default: useRouteFocused } = require('stremio/common/useRouteFocused');
const { default: useDownloads } = require('stremio/common/useDownloads');
const { default: useOnline } = require('stremio/common/useOnline');
const { useCore } = require('stremio/core');
const { useServices, useGamepad } = require('stremio/services');
const { useContentGamepadNavigation } = require('stremio/services/GamepadNavigation');
const { useSettings, useProfile, useFullscreen, useBinaryState, useToast, useStreamingServer, withCoreSuspender, usePlatform, useShortcut, getKeyboardShortcutKey, getKeyboardShortcutKeys, useDiscord, EMPTY_DISCORD_TIMESTAMPS, getPlaybackDiscordActivity, useMediaQuery } = require('stremio/common');
const { EPG_PLAYER_NOW_REFRESH_INTERVAL, getEpgTimeRange, useLiveRefresh } = require('stremio/common/EPG');
const { default: toPath } = require('stremio-router/toPath');
const { useGoBack } = require('stremio-router');
const { Transition, ContextMenu, BottomSheet } = require('stremio/components');
const { default: PlayerNavBar } = require('stremio/components/FloatingNavBar/PlayerNavBar');
const { default: Buffering } = require('./Buffering');
const VolumeChangeIndicator = require('./VolumeChangeIndicator');
const Error = require('./Error');
const ControlBar = require('./ControlBar');
const NextVideoPopup = require('./NextVideoPopup');
const StatisticsMenu = require('./StatisticsMenu');
const OptionsMenu = require('./OptionsMenu');
const { default: CastDevicesMenu } = require('./CastDevicesMenu');
const SubtitlesMenu = require('./SubtitlesMenu');
const { default: LiveSyncSubtitlesModal } = require('./SubtitlesMenu/LiveSync/LiveSync');
const { default: AudioMenu } = require('./AudioMenu');
const SpeedMenu = require('./SpeedMenu');
const QuickMenu = require('./QuickMenu');
const videoPlatform = require('./videoPlatform');
const { getRemoteAction, isRemoteBack } = require('stremio/common/Shortcuts/keyboard');
const { channelHref, retuneHref } = require('./channelSwitch');
const { loadHdrMode, mpvHdrProps } = require('stremio/common/hdrMode');
const { CHANGED_EVENT: ANIME4K_CHANGED, loadAnime4kMode } = require('stremio/common/anime4k');
const { startAnime4kWeb, setAnime4kStreamingServer } = require('stremio/common/anime4kWeb');
const { default: SideDrawerButton } = require('./SideDrawerButton');
const { default: SideDrawer } = require('./SideDrawer');
const { default: PauseInfo } = require('./PauseInfo');
const { isDubbedAudio } = require('stremio/common/xray');
const usePlayer = require('./usePlayer');
const { usePlaybackPositionSync, startTimeFor } = require('./usePlaybackPositionSync');
const formatTime = require('./ControlBar/SeekBar/formatTime');
const { default: usePlayerLandscapeLock } = require('./usePlayerLandscapeLock');
const { default: usePlayOnDevice } = require('./usePlayOnDevice');
const { default: useCastDevice } = require('./useCastDevice');
const { default: useKeyboardSeek } = require('./useKeyboardSeek');
const landingTime = require('./ControlBar/SeekBar/landingTime');
const { isTV } = require('stremio/common/Platform/device');
const useAutoSubtitles = require('./useAutoSubtitles');
const { streamMediaUrl } = require('./streamMediaUrl');
const { companionServiceUrl } = require('./companionService');
const { default: useHumanSubtitles } = require('./useHumanSubtitles');
const { default: useExtensionsBridge, emitPlayerEnded } = require('./useExtensionsBridge');
const { default: ExtensionButtons } = require('./ExtensionButtons');
const { default: useSubtitleGeneration } = require('./useSubtitleGeneration');
const { default: usePlaybackSpeedHold } = require('./usePlaybackSpeedHold');
const { default: useStatistics } = require('./useStatistics');
const useMediaInfo = require('./mediaInfo/useMediaInfo');
const { buildSections } = require('./mediaInfo/sections');
const useSkipSegments = require('./skipSegments/useSkipSegments');
const useWatchParty = require('./useWatchParty');
const { roomCode, partyFromHash, hashWithParty, serverFromHash, takePendingParty, clearPendingParty } = require('./watchParty');
const PartyInvite = require('./PartyInvite');
const PartyTheater = require('./PartyTheater');
const { savedAvatar, saveAvatar } = require('./PartyTheater/avatarModel');
const { languageFromFilename } = require('./subtitleLanguage');
const { loadSourceQueue, takeNextSource } = require('stremio/common/sourceIntelligence/sourceQueue');
const { introOutroFromSegments } = require('./skipSegments/skipSegments');
const { AB_OFF, markAB, abLoopTarget, abLabel, formatClock, frameStepTarget, nextSpeed, MIN_SPEED, MAX_SPEED } = require('./playbackControls');
const useVideo = require('./useVideo');
const useDeadSource = require('./useDeadSource');
const { default: useAudio } = require('./useAudio');
const { default: useSubtitles } = require('./useSubtitles');
const styles = require('./styles');
const Video = require('./Video');
const videoStyles = require('./Video/styles');
const { default: PictureInPictureWindow } = require('./PictureInPictureWindow');
const { default: usePictureInPicture } = require('./usePictureInPicture');
const { default: Indicator } = require('./Indicator/Indicator');
const { IntroOutroPopup } = require('./IntroOutroPopup');
const { MINIMUM_OUTRO_DURATION } = require('stremio/common/CONSTANTS');
const { default: useMediaSession } = require('./useMediaSession');
const { useMiniPlayer } = require('stremio/common/MiniPlayer/MiniPlayerContext');
const MiniPlayerOverlay = require('./MiniPlayerOverlay');
const { default: useAudioDelay } = require('./useAudioDelay');
const screenSizes = require('stremio/common/screen-sizes.less');

const GAMEPAD_HANDLER_ID = 'player';

const CAST_DEVICES_REFRESH_INTERVAL = 5000;
const TORRENT_METADATA_TIMEOUT_MS = 5000;
const CINEMA_MODE_KEY = 'player.cinema';
const PARTY_THEATER_KEY = 'party.theater';
const PAUSE_INFO_DELAY_MS = 2500;
// TV: the arrows' jump happens by itself this long after the last press.
const SUBTITLES_SHEET_QUERY = `(orientation: portrait) and (max-width: ${screenSizes.minimum})`;
const SUBTITLES_PANEL_QUERY = `(orientation: landscape) and (max-width: ${screenSizes.xsmall}) and (max-height: ${screenSizes['phone-landscape-size']})`;

const PreparationNotice = require('stremio/common/PreparationNotice');

const Player = () => {
    const [preparation, setPreparation] = React.useState(null);
    const { stream, streamTransportUrl, metaTransportUrl, type, id, videoId } = useParams();
    const urlParams = React.useMemo(() => ({
        stream,
        streamTransportUrl,
        metaTransportUrl,
        type,
        id,
        videoId
    }), [stream, streamTransportUrl, metaTransportUrl, type, id, videoId]);
    const [queryParams] = useSearchParams();
    const navigate = useNavigate();
    const goBack = useGoBack();
    // Shrunk to the box in a corner while another screen is in use
    // (MiniPlayerContext): no keys, no controller, and leaving or moving to
    // another video happens in the box, not in the screen in use.
    const miniPlayer = useMiniPlayer();
    const minimized = miniPlayer.minimized;
    const leavePlayer = React.useCallback(() => {
        if (minimized) miniPlayer.close(); else goBack();
    }, [minimized, miniPlayer, goBack]);
    const replacePlayerPath = React.useCallback((path) => {
        if (minimized) miniPlayer.replace(path); else navigate(path, { replace: true });
    }, [minimized, miniPlayer, navigate]);
    const { t } = useTranslation();
    const services = useServices();
    const core = useCore();
    const gamepadService = useGamepad();
    const gamepad = minimized ? null : gamepadService;
    const forceTranscoding = React.useMemo(() => {
        return queryParams.has('forceTranscoding');
    }, [queryParams]);
    const profile = useProfile();
    usePlayerLandscapeLock(profile.settings.playerLandscapeLock);
    const [player, videoParamsChanged, streamStateChanged, timeChanged, seek, pausedChanged, ended, nextVideo, syncSubtitles] = usePlayer(urlParams);
    const [settings, updateSettings] = useSettings();
    const streamingServer = useStreamingServer();
    const isTorrent = typeof player.selected?.stream.infoHash === 'string' ||
        player.selected?.stream.url?.startsWith('magnet:') === true;
    const streamingServerOffline = streamingServer.settings?.type === 'Err';
    const video = useVideo();
    const videoLoading = video.state.buffering || !video.state.loaded;
    const loadingStatisticsEnabled = settings.playerLoadingStatistics === true;
    const statistics = useStatistics(player, streamingServer, loadingStatisticsEnabled && videoLoading ? 1000 : 5000);
    const platform = usePlatform();
    const toast = useToast();
    const discord = useDiscord();
    const discordTimestamps = React.useRef(EMPTY_DISCORD_TIMESTAMPS);

    const [seeking, setSeeking] = React.useState(false);
    const [seekPending, setSeekPending] = React.useState(false);

    const [casting, setCasting] = React.useState(() => {
        return services.chromecast.active && services.chromecast.transport.getCastState() === cast.framework.CastState.CONNECTED;
    });
    const playbackDevices = React.useMemo(() => streamingServer.playbackDevices !== null && streamingServer.playbackDevices.type === 'Ready' ? streamingServer.playbackDevices.content : [], [streamingServer]);

    const playerRef = React.useRef(null);
    const bufferingRef = React.useRef();
    const errorRef = React.useRef();

    const [immersed, setImmersed] = React.useState(true);
    const [skipIntroOutroType, setSkipIntroOutroType] = React.useState('intro');
    const setImmersedDebounced = React.useCallback(debounce(setImmersed, 3000), []);
    const barPressed = React.useRef(false);
    const [fullscreen, , exitFullscreen, toggleFullscreen, , setVideoElement] = useFullscreen();
    React.useEffect(() => {
        const el = video.containerRef.current?.querySelector('video');
        setVideoElement(el || null);
        return () => {
            setVideoElement(null);
        };
    }, [video.state.manifest]);

    const [optionsMenuOpen, , closeOptionsMenu, toggleOptionsMenu] = useBinaryState(false);
    const [subtitlesMenuOpen, , closeSubtitlesMenu, toggleSubtitlesMenu] = useBinaryState(false);
    const subtitlesSheet = useMediaQuery(SUBTITLES_SHEET_QUERY);
    const subtitlesPanel = useMediaQuery(SUBTITLES_PANEL_QUERY);
    const subtitlesRaised = subtitlesSheet && subtitlesMenuOpen;
    const [liveSyncMenuOpen, openLiveSyncMenu, closeLiveSyncMenu] = useBinaryState(false);
    const [audioMenuOpen, , closeAudioMenu, toggleAudioMenu] = useBinaryState(false);
    const [speedMenuOpen, , closeSpeedMenu, toggleSpeedMenu] = useBinaryState(false);
    const [statisticsMenuOpen, openStatisticsMenu, closeStatisticsMenu, toggleStatisticsMenu] = useBinaryState(false);
    const [castDevicesMenuOpen, , closeCastDevicesMenu, toggleCastDevicesMenu] = useBinaryState(false);
    const metaItemContent = player.metaItem !== null && player.metaItem.type === 'Ready' ? player.metaItem.content : null;

    const isEpg = (player.live ?? null) !== null;
    const currentEpgVideo = player.live?.currentProgram ?? null;
    const upcomingVideo = isEpg ? player.live?.nextProgram ?? null : player.nextVideo;
    const epgNow = useLiveRefresh('Player', 'player', isEpg, EPG_PLAYER_NOW_REFRESH_INTERVAL);
    const livePlayback = isEpg || video.state.live !== null;
    const seekStart = livePlayback ? video.state.live?.start : 0;
    const seekEnd = livePlayback ? video.state.live?.end : video.state.duration;
    const canSeek = Number.isFinite(seekStart) && Number.isFinite(seekEnd) && seekEnd > seekStart && Number.isFinite(video.state.time);
    // Skip segments: the core's data when it has any, else our own sources.
    const skipSegments = useSkipSegments({
        episodeId: player.selected?.streamRequest?.path?.id ?? null,
        duration: video.state.duration,
        stream: player.selected !== null ? player.selected.stream : null,
        streamingServerUrl: streamingServer.baseUrl ? streamingServer.selected?.transportUrl ?? null : null,
    });
    // Watch party: `?party=CODE` in the player link joins a room; so does an
    // invite opened on the title page before this video started.
    const [partyJoin] = React.useState(() => {
        const room = partyFromHash(window.location.hash);
        if (room !== null) return { room, server: serverFromHash(window.location.hash), invited: false };
        let pending = null;
        try {
            pending = takePendingParty(window.sessionStorage);
        } catch {
            pending = null;
        }
        return pending !== null ? { ...pending, invited: true } : { room: null, server: null, invited: false };
    });
    const [partyRoom, setPartyRoom] = React.useState(partyJoin.room);
    const partyServer = partyRoom !== null && partyRoom === partyJoin.room ? partyJoin.server : null;
    React.useEffect(() => {
        try {
            clearPendingParty(window.sessionStorage);
        } catch {
            // sessionStorage unavailable
        }
        if (!partyJoin.invited) return;
        window.history.replaceState(window.history.state, '', hashWithParty(window.location.hash, partyJoin.room, partyJoin.server));
    }, []);
    const [partyInviteOpen, setPartyInviteOpen] = React.useState(false);
    const closePartyInvite = React.useCallback(() => setPartyInviteOpen(false), []);
    const partyMeta = React.useMemo(() => {
        if (metaItemContent === null || typeof metaItemContent.type !== 'string' || typeof metaItemContent.id !== 'string') return null;
        const videoId = player.selected?.streamRequest?.path?.id ?? null;
        return { type: metaItemContent.type, id: metaItemContent.id, videoId: videoId !== null && videoId !== metaItemContent.id ? videoId : undefined };
    }, [metaItemContent, player.selected]);
    // This person's avatar in the party theater, chosen in "My avatar".
    const [partyAvatar, setPartyAvatar] = React.useState(savedAvatar);
    const [avatarEditorOpen, setAvatarEditorOpen] = React.useState(false);
    const onAvatarSave = React.useCallback((code) => {
        saveAvatar(code);
        setPartyAvatar(code);
        setAvatarEditorOpen(false);
    }, []);
    const watchParty = useWatchParty({
        room: partyRoom,
        name: profile.auth?.user?.fullname || t('WATCH_PARTY_GUEST'),
        avatar: partyAvatar,
        server: partyServer,
        media: window.location.hash.split('?')[0],
        streamingServerUrl: streamingServer.baseUrl ? streamingServer.selected?.transportUrl ?? null : null,
        paused: video.state.paused,
        time: video.state.time,
        setPaused: video.setPaused,
        setTime: video.setTime,
    });
    const onWatchPartyToggle = React.useCallback(() => {
        const room = partyRoom === null ? roomCode() : null;
        setPartyRoom(room);
        window.history.replaceState(window.history.state, '', hashWithParty(window.location.hash, room));
        setPartyInviteOpen(room !== null);
        if (room !== null) {
            toast.show({ type: 'info', title: t('WATCH_PARTY_STARTED', { room }), timeout: 6000 });
        }
    }, [partyRoom, t, toast]);
    const coreHasIntroOutro = player.introOutro !== null && player.introOutro !== undefined &&
        ((player.introOutro.intro && Number.isFinite(player.introOutro.intro.from)) || Number.isFinite(player.introOutro.outro));
    const introOutro = React.useMemo(() => (
        coreHasIntroOutro ? player.introOutro : introOutroFromSegments(skipSegments.segments, video.state.time)
    ), [coreHasIntroOutro, player.introOutro, skipSegments.segments, video.state.time]);
    const [introOutroPopupOpen, openIntroOutroPopup, closeIntroOutroPopup] = useBinaryState(false);
    const [nextVideoPopupDismissal, setNextVideoPopupDismissal] = React.useState(null);
    const nextVideoPopupDismissed = nextVideoPopupDismissal !== null && nextVideoPopupDismissal.stream === video.state.stream &&
        (!isEpg || nextVideoPopupDismissal.programId === currentEpgVideo?.id);
    const outro = Number.isFinite(introOutro?.outro) && Number.isFinite(video.state.duration) &&
        introOutro.outro > 0 && video.state.duration - introOutro.outro >= MINIMUM_OUTRO_DURATION ?
        introOutro.outro : null;
    const liveEpgRange = currentEpgVideo === null ? null : getEpgTimeRange(currentEpgVideo);
    const nextVideoRemainingTime = isEpg ?
        liveEpgRange === null ? null : liveEpgRange.endTime - epgNow
        :
        video.state.time === null || video.state.duration === null ? null : video.state.duration - video.state.time;
    const nextVideoPopupOpen = upcomingVideo !== null &&
        !nextVideoPopupDismissed && settings.bingeWatching && settings.nextVideoNotificationDuration > 0 &&
        ((outro !== null && video.state.time !== null && video.state.time >= outro) ||
            (nextVideoRemainingTime !== null && nextVideoRemainingTime > 0 &&
                nextVideoRemainingTime <= settings.nextVideoNotificationDuration));
    const [sideDrawerOpen, , closeSideDrawer, toggleSideDrawer] = useBinaryState(false);
    const [buttonsMenuOpen, , closeButtonsMenu, toggleButtonsMenu] = useBinaryState(false);
    const [quickMenuOpen, openQuickMenu, closeQuickMenu] = useBinaryState(false);
    // Cinema mode: only the timeline when the controls show (Z / quick menu).
    const [cinemaMode, setCinemaMode] = React.useState(() => {
        try {
            return globalThis.localStorage?.getItem(CINEMA_MODE_KEY) === '1';
        } catch {
            return false;
        }
    });
    const toggleCinemaMode = React.useCallback(() => {
        setCinemaMode((on) => {
            const next = !on;
            try {
                globalThis.localStorage?.setItem(CINEMA_MODE_KEY, next ? '1' : '0');
            } catch {
                // storage unavailable
            }
            return next;
        });
    }, []);

    // Watch party theater (Xbox 360 style): an option; without it the party looks as before.
    const [partyTheater, setPartyTheater] = React.useState(() => {
        try {
            return globalThis.localStorage?.getItem(PARTY_THEATER_KEY) === '1';
        } catch {
            return false;
        }
    });
    const togglePartyTheater = React.useCallback(() => {
        setPartyTheater((on) => {
            const next = !on;
            try {
                globalThis.localStorage?.setItem(PARTY_THEATER_KEY, next ? '1' : '0');
            } catch {
                // storage unavailable
            }
            return next;
        });
    }, []);
    const [emoteWheelOpen, setEmoteWheelOpen] = React.useState(false);

    const menusOpen = React.useMemo(() => {
        return optionsMenuOpen || subtitlesMenuOpen || liveSyncMenuOpen || audioMenuOpen || speedMenuOpen || statisticsMenuOpen || castDevicesMenuOpen || sideDrawerOpen || buttonsMenuOpen || quickMenuOpen || nextVideoPopupOpen;
    }, [optionsMenuOpen, subtitlesMenuOpen, liveSyncMenuOpen, audioMenuOpen, speedMenuOpen, statisticsMenuOpen, castDevicesMenuOpen, sideDrawerOpen, buttonsMenuOpen, quickMenuOpen, nextVideoPopupOpen]);

    // Keyboard and remote: a menu opened from the control bar takes the focus
    // (its selected item, else the first one), and gives it back on close.
    const menuOpener = React.useRef(null);
    React.useEffect(() => {
        if (!menusOpen) {
            const opener = menuOpener.current;
            menuOpener.current = null;
            if (opener instanceof HTMLElement && opener.isConnected && (document.activeElement === null || document.activeElement === document.body)) {
                opener.focus({ preventScroll: true });
            }
            return undefined;
        }
        const frame = requestAnimationFrame(() => {
            const root = playerRef.current;
            if (root === null) return;
            const layers = root.querySelectorAll(`.${styles['menu-layer']}, .${styles['side-drawer-layer']}`);
            const layer = layers.length > 0 ? layers[layers.length - 1] : null;
            const active = document.activeElement;
            if (layer === null || (active instanceof Node && layer.contains(active))) return;
            const focusable = 'button:not([disabled]), a[href], input, [role="button"], [role="menuitem"], [role="option"], [tabindex]:not([tabindex="-1"])';
            const target = layer.querySelector('[aria-checked="true"], [aria-selected="true"], .selected') ?? layer.querySelector(focusable);
            if (target instanceof HTMLElement) {
                if (menuOpener.current === null) menuOpener.current = active;
                if (!target.hasAttribute('tabindex') && !target.matches('button, a[href], input')) target.setAttribute('tabindex', '-1');
                target.focus({ preventScroll: true });
            }
        });
        return () => cancelAnimationFrame(frame);
    }, [menusOpen, optionsMenuOpen, subtitlesMenuOpen, audioMenuOpen, speedMenuOpen, statisticsMenuOpen, castDevicesMenuOpen, sideDrawerOpen]);

    const closeMenus = React.useCallback(() => {
        closeOptionsMenu();
        closeSubtitlesMenu();
        closeLiveSyncMenu();
        closeAudioMenu();
        closeSpeedMenu();
        closeStatisticsMenu();
        closeCastDevicesMenu();
        closeSideDrawer();
        closeButtonsMenu();
        closeQuickMenu();
    }, []);

    const castDevices = React.useMemo(() => {
        return playbackDevices
            .filter(({ type }) => type === 'chromecast' || type === 'tv')
            .sort((a, b) => a.type === b.type ? 0 : a.type === 'chromecast' ? -1 : 1);
    }, [playbackDevices]);
    const [castDevicesSearching, setCastDevicesSearching] = React.useState(false);
    const castDevicesLoading = platform.shell.active && (castDevicesSearching || (streamingServer.playbackDevices !== null && streamingServer.playbackDevices.type === 'Loading'));
    const { streamingUrl: castStreamingUrl } = usePlayOnDevice(player.selected?.stream ?? null);
    const online = useOnline();
    const { add: addDownload, canAdd: canAddDownload, itemsByVideoId, titlesByMetaId, toggle: toggleDownload } = useDownloads(true);
    const downloadItem = player.selected?.streamRequest?.path ? itemsByVideoId.get(player.selected.streamRequest.path.id) ?? null : null;
    const onDownload = React.useCallback(() => {
        if (player.selected?.streamRequest && player.selected?.metaRequest) {
            addDownload(player.selected.stream, player.selected.streamRequest, player.selected.metaRequest);
        }
    }, [player.selected, addDownload]);
    const shellCastSupported = platform.shell.active && castStreamingUrl !== null;
    const refreshCastDevices = React.useCallback(() => {
        if (platform.shell.active) {
            core.transport.dispatch({
                action: 'StreamingServer',
                args: {
                    action: 'RefreshPlaybackDevices',
                }
            });
        }
    }, [platform.shell.active]);
    React.useEffect(() => {
        if (castDevicesMenuOpen && platform.shell.active) {
            setCastDevicesSearching(true);
            refreshCastDevices();
            const interval = setInterval(refreshCastDevices, CAST_DEVICES_REFRESH_INTERVAL);
            const timeout = setTimeout(() => setCastDevicesSearching(false), CAST_DEVICES_REFRESH_INTERVAL);
            return () => {
                clearInterval(interval);
                clearTimeout(timeout);
                setCastDevicesSearching(false);
            };
        }
    }, [castDevicesMenuOpen, refreshCastDevices]);

    const [error, setError] = React.useState(null);
    const pip = usePictureInPicture({ video, shell: platform.shell, error, onWindowOpened: closeMenus });
    const routeFocused = useRouteFocused() || pip.focused;

    const { selectTrack: onAudioTrackSelected, pendingAudioTrackId } = useAudio({
        player,
        video,
        settings,
        streamStateChanged,
    });
    const { audioOutput, audioDelay, changeDelay: onAudioDelayChanged } = useAudioDelay({
        video,
        settings,
        updateSettings,
    });

    // Set from useSubtitleGeneration below: its menu entry needs no tracks.
    const [aiSubtitlesAvailable, setAiSubtitlesAvailable] = React.useState(false);
    const {
        streamSubtitles,
        allSubtitleTracks,
        extraSubtitleTracks,
        selectedExtraSubtitleTrackId,
        subtitlesMenuProps,
        liveSyncMenuProps,
        subtitlesLoading,
    } = useSubtitles({
        player,
        video,
        settings,
        addons: profile.addons,
        hasPremium: profile.hasPremium,
        streamStateChanged,
        syncSubtitles,
        menusOpen,
        routeFocused,
        closeMenus,
        closeSubtitlesMenu,
        toggleSubtitlesMenu,
        closeButtonsMenu,
        openLiveSyncMenu,
        menuAvailable: aiSubtitlesAvailable || video.state.stream !== null,
    });

    const [requestedLanguage, requestLanguage] = React.useState(null);
    const subtitleId = player.selected?.streamRequest?.path?.id;
    React.useEffect(() => requestLanguage(null), [subtitleId]);
    const queueSubtitles = useAutoSubtitles({
        primary: settings.subtitlesLanguage,
        secondary: settings.secondarySubtitlesLanguage,
        requestedLanguage,
        positionMs: video.state.time,
        deferAudio: videoLoading || (video.state.paused && !requestedLanguage),
        stream: player.selected?.stream ?? null,
        serverUrl: streamingServer.baseUrl && !casting ? streamingServer.selected?.transportUrl ?? null : null,
        companionUrl: streamingServer.baseUrl && !casting ? companionServiceUrl(streamingServer.selected?.transportUrl ?? null) : null,
        duration: video.state.duration,
        active: video.state.stream !== null,
        tracks: player.subtitles,
        streamTracks: streamSubtitles,
        addTracks: video.addExtraSubtitlesTracks,
        unverifiedLabel: t('SUBTITLES_UNVERIFIED'),
    });

    useHumanSubtitles({
        stremioId: player.selected?.streamRequest?.path?.id ?? null,
        streamingServerUrl: streamingServer.baseUrl && !casting ? streamingServer.selected?.transportUrl ?? null : null,
        videoParams: video.state.videoParams,
        duration: video.state.duration,
        addExtraSubtitlesTracks: queueSubtitles,
    });

    useExtensionsBridge({
        time: video.state.time,
        duration: video.state.duration,
        paused: video.state.paused,
        meta: metaItemContent !== null ? { id: metaItemContent.id, type: metaItemContent.type, name: metaItemContent.name } : null,
        videoId: player.selected?.streamRequest?.path?.id ?? null,
        seriesInfo: player.seriesInfo ?? null,
        play: () => video.setPaused(false),
        pause: () => video.setPaused(true),
        seek: (time) => commitSeekRef.current(time),
        addExtraSubtitlesTracks: video.addExtraSubtitlesTracks,
    });

    const mediaInfo = useMediaInfo({
        stream: player.selected !== null ? player.selected.stream : null,
        streamingServerUrl: streamingServer.baseUrl && !casting ? streamingServer.selected?.transportUrl ?? null : null,
        active: statisticsMenuOpen,
    });
    const technicalSections = React.useMemo(() => {
        const selectedAudio = Array.isArray(video.state.audioTracks) ?
            video.state.audioTracks.find(({ id }) => id === video.state.selectedAudioTrackId)
            :
            null;
        return buildSections({ ...mediaInfo, selectedAudioLanguage: selectedAudio ? selectedAudio.lang : null });
    }, [mediaInfo, video.state.audioTracks, video.state.selectedAudioTrackId]);
    // The next episode's stream, decoded from its player link (when the core has one).
    const [nextEpisodeStream, setNextEpisodeStream] = React.useState(null);
    const nextPlayerLink = player.nextVideo?.deepLinks?.player ?? null;
    React.useEffect(() => {
        setNextEpisodeStream(null);
        const encoded = typeof nextPlayerLink === 'string' ? nextPlayerLink.match(/^#\/player\/([^/?]+)/)?.[1] : null;
        if (!encoded) return undefined;
        let cancelled = false;
        core.transport.decodeStream(decodeURIComponent(encoded))
            .then((stream) => { if (!cancelled) setNextEpisodeStream(stream); })
            .catch(() => null);
        return () => { cancelled = true; };
    }, [nextPlayerLink]);
    const aiSubtitles = useSubtitleGeneration({
        stream: player.selected !== null ? player.selected.stream : null,
        streamingServerUrl: streamingServer.baseUrl && !casting ? streamingServer.selected?.transportUrl ?? null : null,
        stremioId: player.selected?.streamRequest?.path?.id ?? null,
        subtitlesLanguage: settings.subtitlesLanguage ?? null,
        interfaceLanguage: settings.interfaceLanguage ?? null,
        addExtraSubtitlesTracks: video.addExtraSubtitlesTracks,
        onTrackSelected: subtitlesMenuProps.onExtraSubtitlesTrackSelected,
        nextStream: nextEpisodeStream,
        nextStremioId: player.nextVideo?.id ?? null,
    });
    React.useEffect(() => {
        setAiSubtitlesAvailable(aiSubtitles.available);
    }, [aiSubtitles.available]);

    const playingOnExternalDevice = React.useRef(false);
    const skipIntroPopupDismissed = React.useRef(false);
    const { castToDevice, stopBeforeLocalPlay, isCasting } = useCastDevice(castStreamingUrl, streamingServer.casting, video, playingOnExternalDevice);
    const onCastDeviceSelected = (deviceId) => {
        castToDevice(deviceId);
        closeCastDevicesMenu();
    };

    const VIDEO_SCALES = ['contain', 'cover', 'fill'];
    const VIDEO_SCALE_LABELS = { contain: t('PLAYER_SCALE_FIT'), cover: t('PLAYER_SCALE_CROP'), fill: t('PLAYER_SCALE_STRETCH') };

    const {
        start: startPlaybackSpeedHold,
        finish: finishPlaybackSpeedHold,
        cancel: cancelPlaybackSpeedHold,
        isActive: isPlaybackSpeedHoldActive,
        consumeClick: consumePlaybackSpeedHoldClick,
    } = usePlaybackSpeedHold(routeFocused && !menusOpen, video.state.stream, video.state.playbackSpeed, video.setPlaybackSpeed);
    const detailsHold = React.useRef(null);
    const controlBarRef = React.useRef(null);
    // TV: the remote is in the control bar (↓ from the video).
    const [barFocused, setBarFocused] = React.useState(false);
    const controlBarButtons = React.useCallback(() => controlBarRef.current === null ? [] :
        Array.from(controlBarRef.current.querySelectorAll('[class*="control-bar-button"]'))
            .filter((button) => button.offsetWidth > 0 && !button.classList.contains('disabled')), []);
    const enterControlBar = React.useCallback(() => {
        const buttons = controlBarButtons();
        if (buttons.length === 0) return;
        setBarFocused(true);
        buttons[0].focus();
    }, [controlBarButtons]);
    const leaveControlBar = React.useCallback(() => {
        setBarFocused(false);
        if (controlBarRef.current?.contains(document.activeElement)) document.activeElement.blur();
    }, []);
    // However the focus got into the bar (↓ from the seek bar landed on
    // Play), the bar's arrows take over: → did nothing there before.
    React.useEffect(() => {
        const bar = controlBarRef.current;
        if (!isTV || bar === null) return undefined;
        const onFocusIn = (event) => {
            if (controlBarButtons().includes(event.target)) setBarFocused(true);
        };
        bar.addEventListener('focusin', onFocusIn);
        return () => bar.removeEventListener('focusin', onFocusIn);
    }, [controlBarButtons]);

    const HOLD_DELAY = 400;

    const handleNextVideoNavigation = React.useCallback((deepLinks, bingeWatching, ended) => {
        if (ended) {
            if (bingeWatching) {
                if (deepLinks.player) {
                    replacePlayerPath(toPath(deepLinks.player));
                } else if (deepLinks.metaDetailsStreams) {
                    replacePlayerPath(toPath(deepLinks.metaDetailsStreams));
                }
            } else {
                leavePlayer();
            }

        } else {
            if (deepLinks.player) {
                replacePlayerPath(toPath(deepLinks.player));
            } else if (deepLinks.metaDetailsStreams) {
                replacePlayerPath(toPath(deepLinks.metaDetailsStreams));
            }
        }
    }, [replacePlayerPath, leavePlayer]);

    const onEnded = React.useCallback(() => {
        ended();
        emitPlayerEnded();

        // Live TV channel: the programme is over, tune in again to what is on
        // air now instead of stopping on the last frame.
        if (channelHref(metaItemContent?.links, 'next') !== null || channelHref(metaItemContent?.links, 'previous') !== null) {
            const href = retuneHref(metaItemContent.type, metaItemContent.id, window.location.hash.split('?')[0]);
            if (href !== null) {
                window.location.replace(href);
                return;
            }
        }

        if (isEpg) {
            return;
        }

        if (player.nextVideo !== null) {
            nextVideo();

            const canContinue = online || !titlesByMetaId.has(id) || itemsByVideoId.get(player.nextVideo.id)?.status === 'Finished';
            handleNextVideoNavigation(player.nextVideo.deepLinks, profile.settings.bingeWatching && canContinue, true);
        } else {
            leavePlayer();
        }
    }, [isEpg, metaItemContent, player.nextVideo, profile.settings.bingeWatching, online, id, titlesByMetaId, itemsByVideoId, handleNextVideoNavigation, ended, nextVideo, leavePlayer]);

    // Auto source switch: a source that fails is replaced by the next one from
    // the list the user picked it from; the position is kept (same video id).
    const sourceQueueId = player.selected?.streamRequest?.path?.id ?? null;
    const switchToNextSource = React.useCallback((reason) => {
        const next = takeNextSource(sourceQueueId);
        if (next === null) return false;
        // Long enough to read from the sofa; says when the dub could not be kept.
        const message = next.keptLanguage === false ? `${next.label}
${t('SOURCE_SWITCH_OTHER_LANGUAGE')}` : next.label;
        toast.show({ type: next.keptLanguage === false ? 'alert' : 'info', title: t(reason === 'error' ? 'SOURCE_FAILED_SWITCHING' : 'SOURCE_SWITCHING'), message, timeout: 9000 });
        if (minimized) {
            miniPlayer.replace(next.href.replace(/^#/, ''));
        } else {
            window.location.replace(next.href);
        }
        return true;
    }, [sourceQueueId, t, toast, minimized, miniPlayer]);

    const deadSource = useDeadSource({
        sourceKey: statistics.infoHash !== null && !streamingServerOffline ? `${statistics.infoHash}/${sourceQueueId}` : null,
        starting: !video.state.loaded && error === null,
        stats: statistics.raw,
        onDead: () => switchToNextSource('error'),
    });

    const onError = React.useCallback((error) => {
        console.error('Player', error);
        if (error.critical) {
            if (switchToNextSource('error')) return;
            setError(error);
        } else {
            toast.show({
                type: 'error',
                title: t('ERROR'),
                message: t('PLAYER_VIDEO_ERROR_' + error.code, { defaultValue: error.message }),
                timeout: 3000
            });
        }
    }, [t, toast, switchToNextSource]);

    const onPlayRequested = React.useCallback(() => {
        setSeeking(false);
        if (stopBeforeLocalPlay()) return;
        playingOnExternalDevice.current = false;
        video.setPaused(false);
    }, []);

    const onPlayRequestedDebounced = React.useCallback(debounce(onPlayRequested, 200), []);

    const onPauseRequested = React.useCallback(() => {
        video.setPaused(true);
    }, []);

    const onPauseRequestedDebounced = React.useCallback(debounce(onPauseRequested, 200), []);
    const onMuteRequested = React.useCallback(() => {
        video.setMuted(true);
    }, []);

    const onUnmuteRequested = React.useCallback(() => {
        video.setMuted(false);
    }, []);

    const onVolumeChangeRequested = React.useCallback((volume) => {
        video.setVolume(volume);
    }, []);

    const commitSeek = React.useCallback((time) => {
        if (!canSeek) {
            return;
        }
        const target = Math.max(seekStart, Math.min(seekEnd, time));
        video.setTime(target);
        setSeekPending(true);
        seek(target, video.state.duration, video.state.manifest?.name);
    }, [canSeek, seekStart, seekEnd, video.state.duration, video.state.manifest]);
    const commitSeekRef = React.useRef(commitSeek);
    commitSeekRef.current = commitSeek;
    // The exact point between the account's devices (not live TV, not in a
    // party, where the room decides).
    const positionVideoId = player.selected?.streamRequest?.path?.id ?? null;
    // One notice at a time: a newer point may arrive right after the first.
    const resumedToastRef = React.useRef(null);
    const showResumed = (time) => {
        if (resumedToastRef.current !== null) toast.remove(resumedToastRef.current);
        resumedToastRef.current = toast.show({ type: 'info', title: t('RESUMED_FROM_OTHER_DEVICE', { time }), timeout: 5000 }) ?? null;
    };
    usePlaybackPositionSync({
        videoId: positionVideoId,
        enabled: !isEpg && partyRoom === null && typeof positionVideoId === 'string',
        time: video.state.time,
        duration: video.state.duration,
        paused: video.state.paused,
        libraryItem: player.libraryItem ?? null,
        seekTo: (time) => commitSeekRef.current(time),
        notify: showResumed,
    });
    // The video goes to the scene shown, not to the exact time asked: its
    // picture is a key frame that may be seconds before (SeekBar sets the ref).
    const sceneMomentRef = React.useRef(null);
    const landOnScene = (time) => landingTime(time, sceneMomentRef.current?.(time), video.state.time);
    // Live keeps the short jump: there is no strip of scenes to choose from.
    const scrubUntilOk = isTV || !livePlayback;
    const {
        time: keyboardSeekTime,
        seekBy: seekByKeyboard,
        seekTo: onSeekRequested,
        cancel: cancelKeyboardSeek,
        confirm: confirmKeyboardSeek,
        flush: flushKeyboardSeek,
        release: releaseKeyboardSeek,
    } = useKeyboardSeek({
        time: video.state.time,
        duration: seekEnd,
        minimum: seekStart,
        onSeek: commitSeek,
        setSeeking,
        manual: scrubUntilOk,
        landing: landOnScene,
    });
    // Remote or keyboard: the arrows, pressed or held, pause and move the preview
    // strip; OK seeks there and plays, Back returns to where it was (playing
    // again if it was playing).
    const resumeAfterScrubRef = React.useRef(false);
    const onKeyboardSeekRequested = React.useCallback((offset) => {
        if (!canSeek) {
            return;
        }
        setImmersedDebounced.cancel();
        setImmersed(false);
        if (scrubUntilOk && keyboardSeekTime === null) {
            resumeAfterScrubRef.current = video.state.paused === false;
            if (resumeAfterScrubRef.current) onPauseRequested();
        }
        seekByKeyboard(offset);
    }, [canSeek, seekByKeyboard, keyboardSeekTime, video.state.paused, onPauseRequested, scrubUntilOk]);
    // The strip stays, with the video paused, until OK (seek there and play)
    // or Back (return to where it was): no jump by itself.
    const finishScrubRef = React.useRef(null);
    React.useEffect(() => {
        if (!scrubUntilOk || keyboardSeekTime === null) return undefined;
        const finish = (seek) => {
            if (seek) confirmKeyboardSeek(); else cancelKeyboardSeek();
            if (resumeAfterScrubRef.current) {
                resumeAfterScrubRef.current = false;
                onPlayRequested();
            }
        };
        finishScrubRef.current = finish;
        const onKeyDown = (event) => {
            const action = getRemoteAction(event);
            const ok = event.key === 'Enter' || event.keyCode === 13 || event.code === 'Space';
            const back = isRemoteBack(event) || event.key === 'Escape';
            if (!ok && !back && action !== 'play' && action !== 'pause') return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.repeat) return;
            if (action === 'play' || ok) resumeAfterScrubRef.current = true;
            if (action === 'pause') resumeAfterScrubRef.current = false;
            finish(!back);
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => {
            finishScrubRef.current = null;
            window.removeEventListener('keydown', onKeyDown, true);
        };
    }, [keyboardSeekTime === null, confirmKeyboardSeek, cancelKeyboardSeek, onPlayRequested, scrubUntilOk]);
    // The mouse says OK too: a click on the video or on play goes to the chosen scene.
    const playChosenScene = React.useCallback(() => {
        if (finishScrubRef.current === null) return false;
        resumeAfterScrubRef.current = true;
        finishScrubRef.current(true);
        return true;
    }, []);
    // A click on a scene of the strip: straight there, playing.
    const onSceneSelected = React.useCallback((time) => {
        resumeAfterScrubRef.current = false;
        onSeekRequested(landingTime(time, sceneMomentRef.current?.(time), video.state.time));
        onPlayRequested();
    }, [onSeekRequested, onPlayRequested, video.state.time]);
    const overlayHidden = React.useMemo(() => {
        // The party's avatar editor and invite take the whole screen: the
        // seek bar and the title were drawn over their buttons.
        if (avatarEditorOpen || partyInviteOpen) return true;
        return keyboardSeekTime === null && !(seekPending && video.state.buffering) && immersed && !casting &&
            video.state.paused !== null && !video.state.paused && !menusOpen;
    }, [avatarEditorOpen, partyInviteOpen, keyboardSeekTime, seekPending, video.state.buffering, immersed, casting, video.state.paused, menusOpen]);

    React.useEffect(() => {
        if (!video.state.buffering) {
            setSeekPending(false);
        }
    }, [video.state.buffering]);

    React.useEffect(() => {
        if (!video.state.manifest?.props.includes('subtitlesOffsetMinimum')) {
            return;
        }

        const videoContainerElement = video.containerRef.current;
        const controlBarElement = controlBarRef.current;
        if (!videoContainerElement || !controlBarElement) {
            return;
        }

        const updateSubtitlesOffsetMinimum = () => {
            const videoHeight = videoContainerElement.getBoundingClientRect().height;
            const controlBarHeight = overlayHidden || subtitlesRaised ? 0 : controlBarElement.getBoundingClientRect().height;
            const offsetMinimum = videoHeight > 0 ? Math.ceil(controlBarHeight / videoHeight * 100) : 0;
            video.setSubtitlesOffsetMinimum(offsetMinimum);
        };

        updateSubtitlesOffsetMinimum();

        if (typeof ResizeObserver === 'undefined') {
            window.addEventListener('resize', updateSubtitlesOffsetMinimum);
            return () => window.removeEventListener('resize', updateSubtitlesOffsetMinimum);
        }

        const resizeObserver = new ResizeObserver(updateSubtitlesOffsetMinimum);
        resizeObserver.observe(videoContainerElement);
        resizeObserver.observe(controlBarElement);
        return () => resizeObserver.disconnect();
    }, [overlayHidden, pip.window, subtitlesRaised, video.state.manifest, video.setSubtitlesOffsetMinimum]);

    const onPlaybackSpeedChanged = React.useCallback((speed) => {
        video.setPlaybackSpeed(speed);
        streamStateChanged({ playbackSpeed: speed });
    }, [video.setPlaybackSpeed, streamStateChanged]);

    const onVideoScaleChanged = React.useCallback(() => {
        const currentScale = video.state.videoScale || 'contain';
        const currentIndex = VIDEO_SCALES.indexOf(currentScale);
        const nextScale = VIDEO_SCALES[(currentIndex + 1) % VIDEO_SCALES.length];
        video.setVideoScale(nextScale);
        streamStateChanged({ videoScale: nextScale });
    }, [video.state.videoScale, video.setVideoScale, streamStateChanged]);

    const onDismissNextVideoPopup = React.useCallback(() => {
        setNextVideoPopupDismissal({ stream: video.state.stream, programId: currentEpgVideo?.id });
    }, [video.state.stream, currentEpgVideo?.id]);

    const onIntroOutroButtonClicked = React.useCallback(() => {
        skipIntroOutroType !== 'outro' ?
            onSeekRequested(introOutro.intro.to)
            : onSeekRequested(video.state.duration);
        if (skipIntroOutroType === 'outro') onDismissNextVideoPopup();
        closeIntroOutroPopup();
    }, [skipIntroOutroType, introOutro, video.state.duration, onSeekRequested, onDismissNextVideoPopup, closeIntroOutroPopup]);

    const onDismissIntroOutroPopup = React.useCallback(() => {
        closeIntroOutroPopup();
        if (skipIntroOutroType !== 'outro') {
            // Dismisses this segment only (a recap and the intro are separate).
            skipIntroPopupDismissed.current = introOutro?.intro?.from ?? true;
        } else {
            onDismissNextVideoPopup();
        }
    }, [skipIntroOutroType, introOutro, onDismissNextVideoPopup, closeIntroOutroPopup]);

    const onNextVideoRequested = React.useCallback(() => {
        if (isEpg) {
            return;
        }

        if (player.nextVideo !== null) {
            closeIntroOutroPopup();
            cancelKeyboardSeek();
            nextVideo();

            const deepLinks = player.nextVideo.deepLinks;
            handleNextVideoNavigation(deepLinks, profile.settings.bingeWatching, false);
        }
    }, [player.nextVideo, isEpg, handleNextVideoNavigation, profile.settings, cancelKeyboardSeek, nextVideo]);

    // Touch screens: a tap shows or hides the controls and never pauses.
    const touchScreen = React.useMemo(() => typeof window.matchMedia === 'function' && window.matchMedia('(hover: none) and (pointer: coarse)').matches, []);
    const onVideoClick = React.useCallback(() => {
        if (touchScreen) {
            consumePlaybackSpeedHoldClick();
            if (overlayHidden) {
                setImmersed(false);
                setImmersedDebounced(true);
            } else {
                setImmersedDebounced.cancel();
                setImmersed(true);
            }
            return;
        }
        if (video.state.paused !== null && !consumePlaybackSpeedHoldClick()) {
            if (playChosenScene()) return;
            if (video.state.paused) {
                onPlayRequestedDebounced();
            } else {
                onPauseRequestedDebounced();
            }
        }
    }, [touchScreen, overlayHidden, video.state.paused, consumePlaybackSpeedHoldClick, onPlayRequestedDebounced, onPauseRequestedDebounced]);

    const onVideoDoubleClick = React.useCallback(() => {
        onPlayRequestedDebounced.cancel();
        onPauseRequestedDebounced.cancel();
        toggleFullscreen();
    }, [toggleFullscreen]);

    const onContainerMouseDown = React.useCallback((event) => {
        if (!event.nativeEvent.optionsMenuClosePrevented) {
            closeOptionsMenu();
        }
        if (!subtitlesSheet && !event.nativeEvent.subtitlesMenuClosePrevented) {
            closeSubtitlesMenu();
        }
        if (!event.nativeEvent.liveSyncMenuClosePrevented) {
            closeLiveSyncMenu();
        }
        if (!event.nativeEvent.audioMenuClosePrevented) {
            closeAudioMenu();
        }
        if (!event.nativeEvent.speedMenuClosePrevented) {
            closeSpeedMenu();
        }
        if (!event.nativeEvent.statisticsMenuClosePrevented) {
            closeStatisticsMenu();
        }
        if (!event.nativeEvent.castDevicesMenuClosePrevented) {
            closeCastDevicesMenu();
        }

        if (!event.nativeEvent.quickMenuClosePrevented) {
            closeQuickMenu();
        }

        closeSideDrawer();
    }, [subtitlesSheet]);

    const onContainerMouseMove = React.useCallback(() => {
        setImmersed(false);
        if (!barPressed.current) {
            setImmersedDebounced(true);
        }
    }, []);

    const onContainerMouseLeave = React.useCallback(() => {
        setImmersedDebounced.cancel();
        setImmersed(true);
    }, []);

    const onBarMouseDown = React.useCallback((event) => {
        if (event.button !== 0) return;

        barPressed.current = true;
        setImmersedDebounced.cancel();
        setImmersed(false);
    }, []);

    const onPlayPause = React.useCallback(() => {
        if (playChosenScene()) return;
        if (!menusOpen && !nextVideoPopupOpen && video.state.paused !== null) {
            if (video.state.paused) {
                onPlayRequested();
                setSeeking(false);
            } else {
                onPauseRequested();
            }
        }
    }, [menusOpen, nextVideoPopupOpen, video.state.paused]);

    const onSeekPrev = React.useCallback((event) => {
        if (canSeek && !menusOpen && !nextVideoPopupOpen && video.state.time !== null) {
            const seekDuration = event?.shiftKey ? settings.seekShortTimeDuration : settings.seekTimeDuration;
            const seekTime = video.state.time - seekDuration;
            setSeeking(true);
            onSeekRequested(Math.max(seekTime, 0));
        }
    }, [canSeek, menusOpen, nextVideoPopupOpen, video.state.time]);

    const onSeekNext = React.useCallback((event) => {
        if (canSeek && !menusOpen && !nextVideoPopupOpen && video.state.time !== null) {
            const seekDuration = event?.shiftKey ? settings.seekShortTimeDuration : settings.seekTimeDuration;
            setSeeking(true);
            onSeekRequested(video.state.time + seekDuration);
        }
    }, [canSeek, menusOpen, nextVideoPopupOpen, video.state.time]);

    const onVolumeUp = React.useCallback(() => {
        if (!menusOpen && !nextVideoPopupOpen && video.state.volume !== null) {
            onVolumeChangeRequested(Math.min(video.state.volume + 5, 200));
        }
    }, [menusOpen, nextVideoPopupOpen, video.state.volume]);

    const onVolumeDown = React.useCallback(() => {
        if (!menusOpen && !nextVideoPopupOpen && video.state.volume !== null) {
            onVolumeChangeRequested(Math.max(video.state.volume - 5, 0));
        }
    }, [menusOpen, nextVideoPopupOpen, video.state.volume]);

    const onGamepadSeekAndVol = React.useCallback((axis) => {
        switch(axis) {
            case 'left': {
                onSeekPrev();
                break;
            }
            case 'right': {
                onSeekNext();
                break;
            }
            case 'up': {
                onVolumeUp();
                break;
            }
            case 'down': {
                onVolumeDown();
                break;
            }
        }
    }, [onSeekPrev, onSeekNext, onVolumeUp, onVolumeDown]);

    useContentGamepadNavigation(playerRef, GAMEPAD_HANDLER_ID, !minimized);

    React.useEffect(() => {
        gamepad?.on('buttonX', GAMEPAD_HANDLER_ID, onPlayPause);
        gamepad?.on('analogRight', GAMEPAD_HANDLER_ID, onGamepadSeekAndVol);
        // Triggers: volume (held, they repeat).
        gamepad?.on('triggerLeft', GAMEPAD_HANDLER_ID, onVolumeDown);
        gamepad?.on('triggerRight', GAMEPAD_HANDLER_ID, onVolumeUp);

        return () => {
            gamepad?.off('buttonX', GAMEPAD_HANDLER_ID);
            gamepad?.off('analogRight', GAMEPAD_HANDLER_ID);
            gamepad?.off('triggerLeft', GAMEPAD_HANDLER_ID);
            gamepad?.off('triggerRight', GAMEPAD_HANDLER_ID);
        };
    }, [gamepad, onPlayPause, onGamepadSeekAndVol, onVolumeUp, onVolumeDown]);

    const [torrentMetadataTimedOutFor, setTorrentMetadataTimedOutFor] = React.useState(null);
    const torrentMetadataTimedOut = torrentMetadataTimedOutFor === player.selected;
    const waitingForTorrentEpisode = !torrentMetadataTimedOut && player.metaItem?.type === 'Loading' &&
        !casting && streamingServer.baseUrl !== null &&
        player.selected?.streamRequest?.path?.type === 'series' &&
        typeof player.selected.stream.infoHash === 'string' &&
        (player.selected.stream.fileIdx === null || typeof player.selected.stream.fileIdx === 'undefined') &&
        !player.selected.stream.fileMustInclude?.length;

    React.useEffect(() => {
        if (!waitingForTorrentEpisode) return;
        const timeout = setTimeout(() => setTorrentMetadataTimedOutFor(player.selected), TORRENT_METADATA_TIMEOUT_MS);
        return () => clearTimeout(timeout);
    }, [player.selected, waitingForTorrentEpisode]);

    React.useEffect(() => {
        setError(null);
        cancelKeyboardSeek();
        video.unload();
        setPreparation(null);

        if (player.selected && player.stream?.type === 'Ready' && streamingServer.settings?.type !== 'Loading' && !waitingForTorrentEpisode) {
            const videoId = player.selected.streamRequest?.path?.id ?? null;
            const libraryItem = player.libraryItem ?? null;
            // The core's point, or the exact one another device synced when it
            // is newer (usePlaybackPositionSync).
            const start = isEpg || videoId === null ?
                { time: 0, fromOtherDevice: false }
                : partyRoom !== null ?
                    { time: libraryItem !== null && libraryItem.state.video_id === videoId ? libraryItem.state.timeOffset : 0, fromOtherDevice: false }
                    :
                    startTimeFor({ videoId, libraryItem });
            const startTime = start.time;
            if (start.fromOtherDevice) {
                showResumed(formatTime(startTime));
            }
            video.load({
                stream: {
                    ...player.stream.content,
                    subtitles: []
                },
                autoplay: true,
                time: startTime,
                maxWidth: casting ? null : playbackWidth(),
                prepareBeforePlay: !casting && readPreparation(),
                onPreparation: setPreparation,
                forceTranscoding: forceTranscoding || casting,
                maxAudioChannels: settings.surroundSound ? 32 : 2,
                audioPassthrough: platform.shell.capabilities.audioPassthrough ? settings.audioPassthrough : undefined,
                hardwareDecoding: settings.hardwareDecoding,
                assSubtitlesStyling: settings.assSubtitlesStyling,
                gpuVideoProcessing: settings.gpuVideoProcessing && platform.shell.capabilities.gpuVideoProcessing,
                videoMode: settings.videoMode,
                platform: videoPlatform(platform.name),
                streamingServerURL: streamingServer.baseUrl ?
                    casting ?
                        streamingServer.baseUrl
                        :
                        streamingServer.selected.transportUrl
                    :
                    null,
                seriesInfo: torrentMetadataTimedOut ? null : player.seriesInfo,
                mediaTitle: player.title,
            }, {
                chromecastTransport: services.chromecast.active ? services.chromecast.transport : null,
                shellTransport: platform.shell.active ? platform.shell : null,
            });
        }
    }, [streamingServer.baseUrl, player.selected, player.stream, forceTranscoding, casting, cancelKeyboardSeek, waitingForTorrentEpisode]);

    // HDR mode (desktop app / mpv only): native passthrough or tone mapping to SDR.
    React.useEffect(() => {
        if (!platform.shell.active || video.state.stream === null) return;
        mpvHdrProps(loadHdrMode()).forEach(([name, value]) => {
            platform.shell.send('mpv-set-prop', [name, value]);
        });
    }, [video.state.stream, platform.shell.active]);

    // Anime4K shaders in mpv: on every stream, and live when the setting changes.
    React.useEffect(() => {
        if (!platform.shell.active || !platform.shell.capabilities.anime4k || video.state.stream === null) return;
        const apply = () => platform.shell.send('mpv-set-anime4k', loadAnime4kMode());
        apply();
        window.addEventListener(ANIME4K_CHANGED, apply);
        return () => window.removeEventListener(ANIME4K_CHANGED, apply);
    }, [video.state.stream, platform.shell.active, platform.shell.capabilities.anime4k]);

    // Anime4K in the browser (WebGL2 over the <video>); not on TVs, whose
    // players give no frames to read.
    const anime4kInBrowser = !platform.shell.active && !isTV;
    setAnime4kStreamingServer(streamingServer.selected?.transportUrl ?? null);
    React.useEffect(() => {
        if (!anime4kInBrowser || video.state.stream === null || video.containerRef.current === null) return undefined;
        const container = video.containerRef.current;
        let stop = () => undefined;
        const onStatus = (status) => {
            if (status === 'cors') {
                toast.show({ type: 'info', title: t('ANIME4K_TITLE'), message: t('ANIME4K_WEB_REOPEN'), timeout: 6000 });
            } else if (status === 'slow') {
                toast.show({ type: 'info', title: t('ANIME4K_TITLE'), message: t('ANIME4K_WEB_SLOW'), timeout: 8000 });
            } else if (status === 'unsupported') {
                toast.show({ type: 'error', title: t('ANIME4K_TITLE'), message: t('ANIME4K_WEB_UNSUPPORTED'), timeout: 6000 });
            }
        };
        const apply = () => {
            stop();
            stop = startAnime4kWeb(container, loadAnime4kMode(), onStatus);
        };
        apply();
        window.addEventListener(ANIME4K_CHANGED, apply);
        return () => {
            window.removeEventListener(ANIME4K_CHANGED, apply);
            stop();
        };
    }, [video.state.stream, anime4kInBrowser]);

    React.useEffect(() => {
        !seeking && timeChanged(video.state.time, video.state.duration, video.state.manifest?.name);
    }, [video.state.time, video.state.duration, video.state.manifest, seeking]);

    React.useEffect(() => {
        if (playingOnExternalDevice.current && video.state.paused === false) {
            onPauseRequested();
        } else if (video.state.paused !== null) {
            pausedChanged(video.state.paused);
        }
    }, [video.state.paused]);

    // The core writes the progress down every 3 minutes, and when told that the
    // film plays: closed before that, it was not in Continue watching.
    React.useEffect(() => {
        if (video.state.paused !== false || videoLoading || playingOnExternalDevice.current) return undefined;
        const timer = setTimeout(() => pausedChanged(false), 10000);
        return () => clearTimeout(timer);
    }, [video.state.stream, video.state.paused, videoLoading]);

    React.useEffect(() => {
        videoParamsChanged(video.state.videoParams);
    }, [video.state.videoParams]);

    React.useEffect(() => {
        if (video.state.time !== null && video.state.duration !== null && introOutro !== null && (player.seriesInfo !== null || !coreHasIntroOutro)) {
            const from = introOutro?.intro?.from;
            const to = introOutro?.intro?.to;
            const time = video.state.time;

            if (skipIntroPopupDismissed.current !== from && Number.isFinite(from) && time >= from && time < to) {
                setSkipIntroOutroType(introOutro.intro.type === 'recap' ? 'recap' : 'intro');
                openIntroOutroPopup();
            } else if (outro !== null && time >= outro) {
                if (!settings.bingeWatching || player.nextVideo === null) {
                    if (!nextVideoPopupDismissed) {
                        setSkipIntroOutroType('outro');
                        openIntroOutroPopup();
                    }
                }
            } else {
                closeIntroOutroPopup();
            }
        } else {
            closeIntroOutroPopup();
        }
    }, [player.nextVideo, player.seriesInfo, video.state.time, video.state.duration, introOutro, outro, settings.bingeWatching, nextVideoPopupDismissed, openIntroOutroPopup, closeIntroOutroPopup]);

    React.useEffect(() => {
        skipIntroPopupDismissed.current = false;
        if (!isCasting()) playingOnExternalDevice.current = false;
    }, [video.state.stream, isCasting]);

    React.useEffect(() => {
        if (video.state.stream === null || !video.state.manifest?.props.includes('videoScale')) {
            return;
        }

        video.setVideoScale(player.streamState?.videoScale ?? 'contain');
    }, [player.streamState?.videoScale, video.state.manifest, video.state.stream, video.setVideoScale]);

    React.useEffect(() => {
        if (video.state.manifest?.props.includes('mediaTitle')) {
            video.setMediaTitle(player.title);
        }
    }, [player.title, video.state.manifest, video.setMediaTitle]);

    React.useEffect(() => {
        const speed = player.streamState?.playbackSpeed;
        if (video.state.stream === null || !video.state.manifest?.props.includes('playbackSpeed') || typeof speed !== 'number') {
            return;
        }

        video.setPlaybackSpeed(speed);
    }, [player.streamState?.playbackSpeed, video.state.manifest, video.state.stream, video.setPlaybackSpeed]);

    React.useEffect(() => {
        if (!Array.isArray(video.state.audioTracks) || video.state.audioTracks.length === 0) {
            closeAudioMenu();
        }
    }, [video.state.audioTracks]);

    React.useEffect(() => {
        if (video.state.playbackSpeed === null) {
            closeSpeedMenu();
        }
    }, [video.state.playbackSpeed]);

    React.useEffect(() => {
        const toastFilter = (item) => item?.dataset?.type === 'CoreEvent';
        toast.addFilter(toastFilter);
        const onCastStateChange = () => {
            setCasting(services.chromecast.active && services.chromecast.transport.getCastState() === cast.framework.CastState.CONNECTED);
        };
        const onChromecastServiceStateChange = () => {
            onCastStateChange();
            if (services.chromecast.active) {
                services.chromecast.transport.on(
                    cast.framework.CastContextEventType.CAST_STATE_CHANGED,
                    onCastStateChange
                );
            }
        };
        const onCoreEvent = (name) => {
            if (name === 'PlayingOnDevice') {
                playingOnExternalDevice.current = true;
                onPauseRequested();
            }
        };
        services.chromecast.on('stateChanged', onChromecastServiceStateChange);
        core.on('event', onCoreEvent);
        onChromecastServiceStateChange();
        return () => {
            toast.removeFilter(toastFilter);
            services.chromecast.off('stateChanged', onChromecastServiceStateChange);
            core.off('event', onCoreEvent);
            if (services.chromecast.active) {
                services.chromecast.transport.off(
                    cast.framework.CastContextEventType.CAST_STATE_CHANGED,
                    onCastStateChange
                );
            }
        };
    }, []);

    React.useEffect(() => {
        if (settings.pauseOnMinimize && (platform.shell.state.windowClosed || platform.shell.state.windowHidden)) {
            onPauseRequested();
        }
    }, [settings.pauseOnMinimize, platform.shell.state.windowClosed, platform.shell.state.windowHidden]);

    React.useEffect(() => {
        if (video.state.stream === null || typeof player?.title !== 'string') {
            discordTimestamps.current = EMPTY_DISCORD_TIMESTAMPS;
            discord.setActivity(null);
            return;
        }

        const { activity, timestamps } = getPlaybackDiscordActivity({
            title: player.title,
            image: [metaItemContent?.poster, metaItemContent?.background].find((url) => typeof url === 'string' && url.length > 0 && !url.startsWith(streamingServer.selected?.transportUrl)) ?? null,
            paused: video.state.paused,
            time: video.state.time,
            duration: video.state.duration,
            timestamps: discordTimestamps.current,
        });

        discordTimestamps.current = timestamps;
        discord.setActivity(activity);
    }, [discord.setActivity, player?.title, metaItemContent, streamingServer.selected?.transportUrl, video.state.duration, video.state.paused, video.state.stream, video.state.time]);

    React.useEffect(() => {
        return () => {
            discord.setActivity(null);
        };
    }, [discord.setActivity]);

    useMediaSession(video.state, player, fullscreen, onPlayRequested, onPauseRequested, onNextVideoRequested);

    React.useEffect(() => {
        const onMediaKey = (action) => {
            switch (action) {
                case 'play-pause':
                    if (video.state.paused !== null) {
                        video.state.paused ? onPlayRequested() : onPauseRequested();
                    }
                    break;
                case 'play':
                    onPlayRequested();
                    break;
                case 'pause':
                    onPauseRequested();
                    break;
                case 'next-track':
                    if (!isEpg && player.nextVideo !== null) {
                        video.setTime(0);
                        onNextVideoRequested();
                    }
                    break;
            }
        };
        platform.shell.on('media-key', onMediaKey);
        return () => platform.shell.off('media-key', onMediaKey);
    }, [isEpg, video.state.paused, player.nextVideo, onPlayRequested, onPauseRequested, onNextVideoRequested]);

    useShortcut('seekForward', React.useCallback((combo) => {
        const seekDuration = combo === 1 ? settings.seekShortTimeDuration : settings.seekTimeDuration;
        onKeyboardSeekRequested(seekDuration);
    }, [settings.seekShortTimeDuration, settings.seekTimeDuration, onKeyboardSeekRequested]), !menusOpen && canSeek && !barFocused);

    useShortcut('seekBackward', React.useCallback((combo) => {
        const seekDuration = combo === 1 ? settings.seekShortTimeDuration : settings.seekTimeDuration;
        onKeyboardSeekRequested(-seekDuration);
    }, [settings.seekShortTimeDuration, settings.seekTimeDuration, onKeyboardSeekRequested]), !menusOpen && canSeek && !barFocused);

    useShortcut('mute', React.useCallback(() => {
        video.state.muted === true ? onUnmuteRequested() : onMuteRequested();
    }, [onMuteRequested, onUnmuteRequested, video.state.muted]), !menusOpen);

    useShortcut('volume', React.useCallback((combo) => {
        if (video.state.volume !== null) {
            const volume = combo === 0 ? Math.min(video.state.volume + 5, 200) : Math.max(video.state.volume - 5, 0);
            onVolumeChangeRequested(volume);
        }
    }, [onVolumeChangeRequested, video.state.volume]), !menusOpen);

    useShortcut('audioMenu', React.useCallback(() => {
        closeMenus();
        if (video.state?.audioTracks?.length > 0) {
            toggleAudioMenu();
        }
    }, [closeMenus, video.state?.audioTracks?.length, toggleAudioMenu]));

    useShortcut('infoMenu', React.useCallback(() => {
        closeMenus();
        if (player.metaItem?.type === 'Ready') {
            toggleSideDrawer();
        }
    }, [closeMenus, player.metaItem?.type, toggleSideDrawer]));

    useShortcut('speedMenu', React.useCallback(() => {
        closeMenus();
        if (video.state.playbackSpeed !== null) {
            toggleSpeedMenu();
        }
    }, [closeMenus, video.state.playbackSpeed, toggleSpeedMenu]));

    useShortcut('speed', React.useCallback((combo) => {
        if (video.state.playbackSpeed !== null) {
            const speed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, nextSpeed(video.state.playbackSpeed, combo === 0 ? -1 : 1)));
            onPlaybackSpeedChanged(speed);
        }
    }, [video.state.playbackSpeed, onPlaybackSpeedChanged]), !menusOpen);

    useShortcut('videoScale', onVideoScaleChanged, !menusOpen && video.state.videoScale !== null);

    const selectedStream = player.selected?.stream;
    // Technical panel: always available for a loaded stream; torrent stats are one section of it.
    const statisticsMenuAvailable = selectedStream !== null && selectedStream !== undefined;

    const finishDetailsHold = React.useCallback(() => {
        const hold = detailsHold.current;
        if (hold === null) return null;

        detailsHold.current = null;
        if (hold.phase === 'pending') {
            clearTimeout(hold.timer);
        } else {
            closeStatisticsMenu();
        }
        return hold.phase;
    }, [closeStatisticsMenu]);

    const releaseDetailsHold = React.useCallback(() => {
        if (finishDetailsHold() !== 'pending') return;

        closeMenus();
        if (statisticsMenuAvailable) {
            toggleStatisticsMenu();
        }
    }, [finishDetailsHold, closeMenus, statisticsMenuAvailable, toggleStatisticsMenu]);

    useShortcut('statisticsMenu', React.useCallback(() => {
        if (detailsHold.current !== null || isPlaybackSpeedHoldActive()) return;

        const hold = { phase: 'pending', timer: null };
        hold.timer = setTimeout(() => {
            hold.phase = 'held';
            hold.timer = null;
            if (statisticsMenuAvailable) {
                closeMenus();
                openStatisticsMenu();
            }
        }, HOLD_DELAY);
        detailsHold.current = hold;
    }, [statisticsMenuAvailable, closeMenus, openStatisticsMenu, isPlaybackSpeedHoldActive]), routeFocused);

    useShortcut('playNext', React.useCallback(() => {
        closeMenus();
        if (!isEpg && player.nextVideo !== null) {
            nextVideo();
            const deepLinks = player.nextVideo.deepLinks;
            handleNextVideoNavigation(deepLinks, false, false);
        }
    }, [isEpg, closeMenus, player.nextVideo, nextVideo, handleNextVideoNavigation]));

    useShortcut('exit', React.useCallback(() => {
        // Escape / remote Back: an open menu closes first, the next press leaves.
        if (menusOpen && !nextVideoPopupOpen) {
            closeMenus();
            return;
        }
        closeMenus();
        if (buttonsMenuOpen) return;
        // When escExitFullscreen is enabled, FullscreenProvider handles the first
        // Escape press by leaving fullscreen. Only skip navigating back in that case,
        // otherwise Escape would never exit the player in windowed mode.
        if (settings.escExitFullscreen && fullscreen) {
            return;
        }
        // PC: with the controls hidden, the first Escape shows them (it was
        // easy to leave the film by accident); the next one leaves.
        if (!isTV && !touchScreen && overlayHidden && !video.state.paused) {
            setImmersedDebounced.cancel();
            setImmersed(false);
            setImmersedDebounced(true);
            return;
        }
        goBack();
    }, [menusOpen, nextVideoPopupOpen, closeMenus, buttonsMenuOpen, settings.escExitFullscreen, fullscreen, goBack, touchScreen, overlayHidden, video.state.paused]));

    // ---- TV remote: quick menu, media keys, number keys -------------------

    // A-B repeat: B marks A, then B, then clears; playback loops between them.
    const [abRepeat, setAbRepeat] = React.useState(AB_OFF);
    const abRepeatAvailable = canSeek && !livePlayback;
    React.useEffect(() => {
        setAbRepeat(AB_OFF);
    }, [player.selected]);
    React.useEffect(() => {
        const target = abLoopTarget(abRepeat, video.state.time);
        if (target !== null) {
            commitSeek(target);
        }
    }, [abRepeat, video.state.time, commitSeek]);
    const onAbRepeatRequested = React.useCallback(() => {
        if (!abRepeatAvailable) return;
        const next = markAB(abRepeat, video.state.time);
        setAbRepeat(next);
        toast.show({
            type: 'info',
            title: next.a === null ? t('QUICK_MENU_AB_CLEARED') : next.b === null ? t('QUICK_MENU_AB_SET_A') : t('QUICK_MENU_AB_SET_B', { range: abLabel(next) }),
            timeout: 2000,
        });
    }, [abRepeatAvailable, abRepeat, video.state.time, t, toast]);
    useShortcut('abRepeat', onAbRepeatRequested, !menusOpen);
    useShortcut('cinemaMode', toggleCinemaMode, !menusOpen);

    // Theater on: E (or Y on a controller) opens the wheel of reactions.
    const theaterActive = partyRoom !== null && partyTheater && watchParty.status === 'on';
    const toggleEmoteWheel = React.useCallback(() => setEmoteWheelOpen((open) => !open), []);
    useShortcut('partyEmotes', toggleEmoteWheel, theaterActive && !menusOpen && !avatarEditorOpen);
    React.useEffect(() => {
        if (!theaterActive) {
            setEmoteWheelOpen(false);
            setAvatarEditorOpen(false);
            return undefined;
        }
        gamepad?.on('buttonY', GAMEPAD_HANDLER_ID, toggleEmoteWheel);
        return () => gamepad?.off('buttonY', GAMEPAD_HANDLER_ID);
    }, [gamepad, theaterActive, toggleEmoteWheel]);

    // Samsung TV: AVPlay draws the film on its own plane, full screen, under the
    // page, so the theater's screen is matched by hand (else the film runs
    // behind the curtains and seats). The rect is in screen pixels: the layer's
    // place in the player, which fills the screen, zoom or not.
    // Opening a stream sets the full screen, so placed again once it is open.
    const videoOpen = video.state.stream !== null && video.state.duration !== null;
    React.useEffect(() => {
        const avplay = globalThis.webapis?.avplay;
        if (!avplay || !videoOpen) return undefined;
        const place = () => {
            try {
                const layer = video.containerRef.current;
                const player = playerRef.current;
                if (!theaterActive || !layer || !player) {
                    avplay.setDisplayRect(0, 0, window.innerWidth, window.innerHeight);
                    return;
                }
                const outer = player.getBoundingClientRect();
                const inner = layer.getBoundingClientRect();
                const x = (inner.left - outer.left) / outer.width * window.innerWidth;
                const y = (inner.top - outer.top) / outer.height * window.innerHeight;
                avplay.setDisplayRect(Math.round(x), Math.round(y), Math.round(inner.width / outer.width * window.innerWidth), Math.round(inner.height / outer.height * window.innerHeight));
            } catch {
                // Not open yet: the player sets the full screen when it opens.
            }
        };
        // After the layout of the theater class.
        const frame = requestAnimationFrame(place);
        window.addEventListener('resize', place);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', place);
        };
    }, [theaterActive, videoOpen, video.state.stream]);

    // Frame by frame (pauses first). AVPlay seeks to key frames, so it is web/desktop only.
    const frameStepAvailable = canSeek && !livePlayback && !globalThis.webapis?.avplay;
    // mpv (Windows and Android apps) steps one decoded frame itself: exact even when
    // frame times are irregular. Elsewhere, seek by one frame at the source rate.
    const nativeFrameStep = Array.isArray(video.state.manifest?.commands) && video.state.manifest.commands.includes('frameStep');
    const onFrameStepRequested = React.useCallback((direction) => {
        if (!frameStepAvailable) return;
        if (!video.state.paused) {
            onPauseRequested();
        }
        if (nativeFrameStep) {
            video.stepFrame(direction);
            return;
        }
        commitSeek(frameStepTarget(video.state.time, direction, mediaInfo.info?.video?.fps));
    }, [frameStepAvailable, nativeFrameStep, video.stepFrame, video.state.paused, video.state.time, mediaInfo.info, onPauseRequested, commitSeek]);
    useShortcut('frameStep', React.useCallback((combo) => {
        onFrameStepRequested(combo === 0 ? -1 : 1);
    }, [onFrameStepRequested]), !menusOpen);

    // Manual intro marks (quick menu): OK marks the start, OK again the end; OK on a saved mark clears it.
    const [introMarkStart, setIntroMarkStart] = React.useState(null);
    React.useEffect(() => {
        setIntroMarkStart(null);
    }, [player.selected]);
    const manualIntro = skipSegments.segments.find((segment) => segment.type === 'intro' && segment.source === 'manual') ?? null;
    const currentIntro = skipSegments.segments.find((segment) => segment.type === 'intro') ?? null;
    const introMarkLabel = introMarkStart !== null ?
        t('QUICK_MENU_MARK_INTRO_END', { start: formatClock(introMarkStart) })
        :
        currentIntro !== null ?
            `${formatClock(currentIntro.start)} → ${formatClock(currentIntro.end)} · ${t(`SKIP_SOURCE_${currentIntro.source}`, { defaultValue: currentIntro.source })}`
            :
            null;
    const onMarkIntroRequested = React.useCallback(() => {
        const time = video.state.time;
        if (!Number.isFinite(time)) return;
        if (introMarkStart === null) {
            if (manualIntro !== null) {
                skipSegments.mark('intro', null, null);
                toast.show({ type: 'info', title: t('QUICK_MENU_MARK_INTRO_CLEARED'), timeout: 2000 });
            } else {
                setIntroMarkStart(time);
            }
            return;
        }
        if (time - introMarkStart >= 3000) {
            skipSegments.mark('intro', introMarkStart, time);
            toast.show({ type: 'success', title: t('QUICK_MENU_MARK_INTRO_SAVED', { range: `${formatClock(introMarkStart)} → ${formatClock(time)}` }), timeout: 2500 });
        }
        setIntroMarkStart(null);
    }, [video.state.time, introMarkStart, manualIntro, skipSegments.mark, t, toast]);

    const onSeekStepChanged = React.useCallback((seekTimeDuration) => {
        core.transport.dispatch({
            action: 'Ctx',
            args: { action: 'UpdateSettings', args: { ...profile.settings, seekTimeDuration } },
        });
    }, [profile.settings]);

    // External subtitles: a file (web/desktop) or a URL (also on the TV).
    const onLoadSubtitlesFile = React.useCallback((name, buffer) => {
        video.addLocalSubtitles(name, buffer);
    }, [video.addLocalSubtitles]);
    const onLoadSubtitlesUrl = React.useCallback((url) => {
        const name = decodeURIComponent(url.split('?')[0].split('/').pop() || url);
        const track = { id: `URL_${url}`, lang: languageFromFilename(name), label: name, origin: t('SUBTITLES_ORIGIN_URL'), url, embedded: false };
        video.addExtraSubtitlesTracks([track]);
        subtitlesMenuProps.onExtraSubtitlesTrackSelected(track);
    }, [video.addExtraSubtitlesTracks, subtitlesMenuProps, t]);

    const quickMenuState = React.useMemo(() => ({
        ...subtitlesMenuProps,
        subtitlesMenuAvailable: aiSubtitlesAvailable || video.state.stream !== null,
        live: livePlayback,
        audioTracks: video.state.audioTracks,
        selectedAudioTrackId: video.state.selectedAudioTrackId,
        playbackSpeed: video.state.playbackSpeed,
        videoScale: video.state.videoScale,
        videoScaleLabel: VIDEO_SCALE_LABELS[video.state.videoScale || 'contain'],
        statisticsAvailable: statisticsMenuAvailable,
        seekTimeDuration: canSeek ? settings.seekTimeDuration : null,
        abRepeatAvailable,
        abRepeatLabel: abLabel(abRepeat),
        frameStepAvailable,
        frameStepLabel: Number.isFinite(video.state.time) ? formatClock(video.state.time, true) : null,
        introMarkAvailable: skipSegments.available && canSeek,
        nextSourceAvailable: loadSourceQueue(sourceQueueId).length > 0,
        introMarkLabel,
        watchPartyAvailable: video.state.stream !== null && canSeek,
        watchPartyLabel: partyRoom === null ? null : `${partyRoom} · ${watchParty.status === 'on' ? watchParty.members.length : '…'}`,
        watchPartyError: watchParty.status === 'error',
        partyTheater: partyRoom !== null ? partyTheater : undefined,
        partyEmotesAvailable: theaterActive,
        partyAvatarAvailable: theaterActive,
        partyInviteAvailable: partyRoom !== null,
        cinemaMode,
    }), [cinemaMode, partyTheater, theaterActive, partyRoom, watchParty.status, watchParty.members, sourceQueueId, skipSegments.available, introMarkLabel, subtitlesMenuProps, aiSubtitlesAvailable, video.state.audioTracks, video.state.selectedAudioTrackId, video.state.playbackSpeed, video.state.videoScale, statisticsMenuAvailable, canSeek, settings.seekTimeDuration, abRepeatAvailable, abRepeat, frameStepAvailable, video.state.time, livePlayback]);

    const onQuickMenuAction = React.useCallback(({ type, payload }) => {
        switch (type) {
            case 'subtitles':
                if (payload.kind === 'embedded') {
                    subtitlesMenuProps.onSubtitlesTrackSelected(payload.track);
                } else if (payload.kind === 'extra') {
                    subtitlesMenuProps.onExtraSubtitlesTrackSelected(payload.track);
                } else {
                    subtitlesMenuProps.onSubtitlesTrackSelected(null);
                    subtitlesMenuProps.onExtraSubtitlesTrackSelected(null);
                }
                break;
            case 'subtitlesDelay':
                subtitlesMenuProps.onExtraSubtitlesDelayChanged(payload);
                break;
            case 'audio':
                onAudioTrackSelected(payload);
                break;
            case 'speed':
                onPlaybackSpeedChanged(payload);
                break;
            case 'scale':
                onVideoScaleChanged();
                break;
            case 'seekStep':
                onSeekStepChanged(payload);
                break;
            case 'abRepeat':
                onAbRepeatRequested();
                break;
            case 'frameStep':
                onFrameStepRequested(payload);
                break;
            case 'markIntro':
                onMarkIntroRequested();
                break;
            case 'nextSource':
                switchToNextSource('manual');
                break;
            case 'watchParty':
                // Starting opens the invite: the menu left open under it took
                // the remote's OK too (and could end the party right away).
                if (partyRoom === null) closeMenus();
                onWatchPartyToggle();
                break;
            case 'cinemaMode':
                toggleCinemaMode();
                break;
            case 'partyTheater':
                togglePartyTheater();
                break;
            case 'partyEmotes':
                closeMenus();
                setEmoteWheelOpen(true);
                break;
            case 'partyInvite':
                closeMenus();
                setPartyInviteOpen(true);
                break;
            case 'partyAvatar':
                closeMenus();
                setEmoteWheelOpen(false);
                setAvatarEditorOpen(true);
                break;
            case 'openMenu':
                closeMenus();
                if (payload === 'subtitles') toggleSubtitlesMenu();
                if (payload === 'audio') toggleAudioMenu();
                if (payload === 'speed') toggleSpeedMenu();
                if (payload === 'statistics') openStatisticsMenu();
                break;
        }
    }, [subtitlesMenuProps, onAudioTrackSelected, onPlaybackSpeedChanged, onVideoScaleChanged, onSeekStepChanged, onAbRepeatRequested, onFrameStepRequested, onMarkIntroRequested, switchToNextSource, onWatchPartyToggle, partyRoom, toggleCinemaMode, togglePartyTheater, closeMenus, toggleSubtitlesMenu, toggleAudioMenu, toggleSpeedMenu, openStatisticsMenu]);

    const toggleQuickMenu = React.useCallback(() => {
        const wasOpen = quickMenuOpen;
        closeMenus();
        if (!wasOpen) openQuickMenu();
    }, [quickMenuOpen, closeMenus, openQuickMenu]);
    // Start / Menu on a controller: the quick menu, as OK on the TV remote.
    React.useEffect(() => {
        gamepad?.on('buttonStart', GAMEPAD_HANDLER_ID, toggleQuickMenu);
        return () => gamepad?.off('buttonStart', GAMEPAD_HANDLER_ID);
    }, [gamepad, toggleQuickMenu]);
    useShortcut('quickMenu', toggleQuickMenu, routeFocused);

    React.useEffect(() => {
        if (!routeFocused) return undefined;
        const onKeyDown = (event) => {
            if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
            const action = getRemoteAction(event);
            if (action !== null) {
                event.preventDefault();
                if (action === 'play') onPlayRequested();
                if (action === 'pause') onPauseRequested();
                if (action === 'stop') goBack();
                if (action === 'next' || action === 'previous') {
                    // Live TV: channel up/down when the addon lists neighbours.
                    const href = channelHref(metaItemContent?.links, action);
                    if (href !== null) {
                        window.location.replace(href);
                    } else if (action === 'next') {
                        onNextVideoRequested();
                    }
                }
                return;
            }
            // PC keyboard: Page Up / Page Down change channel, as on the remote.
            if ((event.key === 'PageUp' || event.key === 'PageDown') && !event.repeat) {
                const href = channelHref(metaItemContent?.links, event.key === 'PageUp' ? 'next' : 'previous');
                if (href !== null) {
                    event.preventDefault();
                    window.location.replace(href);
                    return;
                }
            }
            if (menusOpen) return;
            // TV: ↓ on the bare video goes to the control bar (its buttons
            // were out of the remote's reach).
            if (isTV && !barFocused && (event.key === 'ArrowDown' || event.keyCode === 40) && !event.repeat) {
                const target = document.activeElement;
                const inside = target instanceof HTMLElement && target !== document.body && controlBarRef.current?.contains(target) === false && target.closest('button, a, input, [role="button"], [tabindex]:not([tabindex="-1"])');
                if (!inside) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    enterControlBar();
                    return;
                }
            }
            // OK / Enter on the bare video: play/pause on the TV (the quick
            // menu is on the yellow key and the bar's ⋯), the quick menu elsewhere.
            const target = document.activeElement;
            const onControl = target instanceof HTMLElement && target !== document.body && target.closest('button, a, input, [role="button"], [tabindex]:not([tabindex="-1"])');
            if ((event.key === 'Enter' || event.keyCode === 13) && !onControl && !event.repeat) {
                event.preventDefault();
                // While the skip button is up, one OK skips (intro, recap or credits).
                if (introOutroPopupOpen) {
                    onIntroOutroButtonClicked();
                } else if (isTV && video.state.paused !== null) {
                    if (video.state.paused) onPlayRequested(); else onPauseRequested();
                    setImmersed(false);
                    setImmersedDebounced(true);
                } else {
                    openQuickMenu();
                }
                return;
            }
            // Number keys: jump to 0%, 10% … 90% of the video.
            const digit = /^Digit(\d)$|^Numpad(\d)$/.exec(event.code || '') ?? (/^\d$/.test(event.key) ? [null, event.key] : null);
            if (digit !== null && canSeek && Number.isFinite(video.state.duration) && !event.shiftKey) {
                event.preventDefault();
                onSeekRequested(video.state.duration * Number(digit[1] ?? digit[2]) / 10);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [routeFocused, menusOpen, canSeek, video.state.duration, video.state.paused, onPlayRequested, onPauseRequested, onNextVideoRequested, onSeekRequested, openQuickMenu, goBack, introOutroPopupOpen, onIntroOutroButtonClicked, metaItemContent, barFocused, enterControlBar]);

    // TV: in the control bar, ←/→ walk its buttons (OK presses one), ↑ or
    // Back return to the video. The bar stays up meanwhile.
    React.useEffect(() => {
        if (!isTV || !barFocused) return undefined;
        setImmersedDebounced.cancel();
        setImmersed(false);
        if (menusOpen) {
            setBarFocused(false);
            return undefined;
        }
        const onKeyDown = (event) => {
            const key = event.key;
            const left = key === 'ArrowLeft' || event.keyCode === 37;
            const right = key === 'ArrowRight' || event.keyCode === 39;
            const up = key === 'ArrowUp' || event.keyCode === 38;
            const down = key === 'ArrowDown' || event.keyCode === 40;
            if (!left && !right && !up && !down && !isRemoteBack(event)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (left || right) {
                const buttons = controlBarButtons();
                const index = buttons.indexOf(document.activeElement);
                const next = buttons[Math.min(buttons.length - 1, Math.max(0, (index === -1 ? 0 : index) + (right ? 1 : -1)))];
                next?.focus();
                return;
            }
            if (down) return;
            leaveControlBar();
        };
        const onFocusOut = () => {
            // Focus went elsewhere (a menu opened): the bar's mode ends.
            setTimeout(() => {
                if (!controlBarRef.current?.contains(document.activeElement)) setBarFocused(false);
            }, 0);
        };
        const bar = controlBarRef.current;
        window.addEventListener('keydown', onKeyDown, true);
        bar?.addEventListener('focusout', onFocusOut);
        return () => {
            window.removeEventListener('keydown', onKeyDown, true);
            bar?.removeEventListener('focusout', onFocusOut);
            setImmersedDebounced(true);
        };
    }, [barFocused, menusOpen]);

    React.useLayoutEffect(() => {
        if (!routeFocused) {
            finishDetailsHold();
        }

        const onKeyDown = (e) => {
            const keyboardKey = getKeyboardShortcutKey(e);
            if (keyboardKey !== 'Space' || e.repeat) return;
            if (menusOpen || detailsHold.current !== null || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

            startPlaybackSpeedHold('keyboard');
        };

        const onKeyUp = (e) => {
            const keyboardKeys = getKeyboardShortcutKeys(e);

            if (keyboardKeys.includes('KeyD') || keyboardKeys.includes('D')) {
                releaseDetailsHold();
                return;
            }

            if (!keyboardKeys.includes('Space') && !keyboardKeys.includes('ArrowRight') && !keyboardKeys.includes('ArrowLeft')) return;
            if (e.ctrlKey || e.metaKey || e.altKey || (e.shiftKey && keyboardKeys.includes('Space'))) {
                if (keyboardKeys.includes('Space')) finishPlaybackSpeedHold('keyboard');
                return;
            }

            if (keyboardKeys.includes('ArrowRight') || keyboardKeys.includes('ArrowLeft')) {
                releaseKeyboardSeek();
                setImmersed(false);
                setImmersedDebounced(true);
                return;
            }
            if (keyboardKeys.includes('Space')) {
                const phase = finishPlaybackSpeedHold('keyboard');
                if (phase === 'pending' && !menusOpen && video.state.paused !== null) {
                    if (video.state.paused) {
                        onPlayRequested();
                        setSeeking(false);
                    } else {
                        onPauseRequested();
                    }
                }
            }
        };

        const onWheel = ({ deltaY }) => {
            if (menusOpen || video.state.volume === null) return;

            if (deltaY > 0) {
                onVolumeChangeRequested(Math.max(video.state.volume - 5, 0));
            } else {
                if (video.state.volume < 100) {
                    onVolumeChangeRequested(Math.min(video.state.volume + 5, 100));
                }
            }
        };

        const onMouseDownHold = (e) => {
            if (e.button !== 0) return; // left mouse button only
            if (menusOpen || detailsHold.current !== null) return;
            if (controlBarRef.current && controlBarRef.current.contains(e.target)) return;

            startPlaybackSpeedHold('pointer');
        };

        const onMouseUp = (e) => {
            if (e.button !== 0) return;

            finishPlaybackSpeedHold('pointer');
        };

        const onBlur = () => {
            cancelPlaybackSpeedHold();
            finishDetailsHold();
            flushKeyboardSeek();
            setImmersed(false);
            setImmersedDebounced(true);
        };

        if (routeFocused) {
            window.addEventListener('keyup', onKeyUp);
            window.addEventListener('keydown', onKeyDown);
            window.addEventListener('wheel', onWheel);
            window.addEventListener('mousedown', onMouseDownHold);
            window.addEventListener('mouseup', onMouseUp);
            window.addEventListener('blur', onBlur);
        } else {
            cancelKeyboardSeek();
        }
        return () => {
            window.removeEventListener('keyup', onKeyUp);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('wheel', onWheel);
            window.removeEventListener('mousedown', onMouseDownHold);
            window.removeEventListener('mouseup', onMouseUp);
            window.removeEventListener('blur', onBlur);
        };
    }, [routeFocused, menusOpen, video.state.volume, video.state.paused, finishDetailsHold, releaseDetailsHold, cancelKeyboardSeek, flushKeyboardSeek, releaseKeyboardSeek, startPlaybackSpeedHold, finishPlaybackSpeedHold, cancelPlaybackSpeedHold]);

    React.useEffect(() => {
        video.events.on('error', onError);
        video.events.on('ended', onEnded);

        return () => {
            video.events.off('error', onError);
            video.events.off('ended', onEnded);
        };
    }, [onEnded, onError]);

    React.useEffect(() => {
        const onBarMouseUp = () => {
            if (!barPressed.current) return;

            barPressed.current = false;
            setImmersedDebounced(true);
        };

        window.addEventListener('mouseup', onBarMouseUp);
        window.addEventListener('blur', onBarMouseUp);
        pip.window?.addEventListener('mouseup', onBarMouseUp);
        return () => {
            window.removeEventListener('mouseup', onBarMouseUp);
            window.removeEventListener('blur', onBarMouseUp);
            pip.window?.removeEventListener('mouseup', onBarMouseUp);
        };
    }, [pip.window]);

    // Picture-in-picture comes from usePictureInPicture (upstream): the
    // desktop shell's own window, or a document PiP window in browsers.
    useShortcut('pictureInPicture', pip.toggle, pip.supported && !isTV);

    // The mini player: back to the previous screen with the video still
    // playing in a corner (the router keeps this player mounted).
    const miniPlayerSupported = !isTV && !casting && !theaterActive;
    const onMiniPlayerRequested = React.useCallback(() => {
        if (pip.active) pip.toggle();
        if (fullscreen) exitFullscreen();
        closeMenus();
        miniPlayer.requestMinimize();
        goBack();
    }, [fullscreen, exitFullscreen, closeMenus, miniPlayer, goBack, pip]);
    useShortcut('miniPlayer', onMiniPlayerRequested, miniPlayerSupported);

    // Small: the box, or the desktop window in picture-in-picture. Only the
    // video and the few controls of MiniPlayerOverlay.
    const compact = minimized || (platform.shell.active && pip.active);
    React.useEffect(() => {
        if (compact) closeMenus();
    }, [compact]);

    // Desktop app: mpv draws under the page, over the whole window; in the box
    // it draws only there (the screen in use has a hole there, router CSS).
    React.useEffect(() => {
        if (!platform.shell.active || !minimized || video.state.stream === null) return undefined;
        const send = (name, value) => platform.shell.send('mpv-set-prop', [name, value]);
        const ratio = (value) => Math.min(1, Math.max(0, value));
        let last = '';
        const place = () => {
            const box = playerRef.current?.getBoundingClientRect();
            const frame = playerRef.current?.closest('.routes-container')?.getBoundingClientRect();
            if (!box || !frame || frame.width === 0 || frame.height === 0) return;
            const margins = [
                ratio((box.left - frame.left) / frame.width),
                ratio((frame.right - box.right) / frame.width),
                ratio((box.top - frame.top) / frame.height),
                ratio((frame.bottom - box.bottom) / frame.height),
            ];
            const key = margins.map((value) => value.toFixed(4)).join();
            if (key === last) return;
            last = key;
            send('video-margin-ratio-left', margins[0]);
            send('video-margin-ratio-right', margins[1]);
            send('video-margin-ratio-top', margins[2]);
            send('video-margin-ratio-bottom', margins[3]);
        };
        // Subtitles inside the box, not in the hidden margins around it.
        send('sub-use-margins', false);
        place();
        const observer = new ResizeObserver(place);
        if (playerRef.current) observer.observe(playerRef.current);
        window.addEventListener('resize', place);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', place);
            ['left', 'right', 'top', 'bottom'].forEach((side) => send(`video-margin-ratio-${side}`, 0));
            send('sub-use-margins', true);
        };
    }, [platform.shell.active, minimized, video.state.stream]);

    // Title info over the video after a few seconds paused.
    const pauseInfoEligible = video.state.paused === true && video.state.loaded === true && !video.state.buffering && error === null &&
        !menusOpen && keyboardSeekTime === null && metaItemContent !== null && !isEpg && !casting;
    const [pauseInfoVisible, setPauseInfoVisible] = React.useState(false);
    React.useEffect(() => {
        if (!pauseInfoEligible) {
            setPauseInfoVisible(false);
            return undefined;
        }
        const timer = setTimeout(() => setPauseInfoVisible(true), PAUSE_INFO_DELAY_MS);
        return () => clearTimeout(timer);
    }, [pauseInfoEligible]);

    React.useLayoutEffect(() => {
        return () => {
            clearTimeout(detailsHold.current?.timer);
            setImmersedDebounced.cancel();
            onPlayRequestedDebounced.cancel();
            onPauseRequestedDebounced.cancel();
        };
    }, []);

    return (
        <div ref={playerRef} className={classnames(styles['player-container'], { [styles['overlayHidden']]: overlayHidden, [styles['cinema']]: cinemaMode, [styles['theater']]: theaterActive, [styles['compact']]: compact })}
            onMouseDown={onContainerMouseDown}
            onMouseMove={onContainerMouseMove}
            onMouseOver={onContainerMouseMove}
            onMouseLeave={onContainerMouseLeave}>
            <Video
                ref={video.containerRef}
                className={classnames(styles['layer'], styles['video-layer'], { [styles['raised']]: subtitlesRaised })}
                onClick={onVideoClick}
                onDoubleClick={onVideoDoubleClick}
            />
            {
                theaterActive ?
                    <PartyTheater
                        className={classnames(styles['layer'], styles['theater-layer'])}
                        people={watchParty.people}
                        selfId={watchParty.selfId}
                        emotes={watchParty.emotes}
                        wheelOpen={emoteWheelOpen}
                        onWheelToggle={setEmoteWheelOpen}
                        onEmote={watchParty.sendEmote}
                        avatar={partyAvatar}
                        editorOpen={avatarEditorOpen}
                        onEditorToggle={setAvatarEditorOpen}
                        onAvatarSave={onAvatarSave}
                    />
                    :
                    null
            }
            {
                !video.state.loaded ?
                    <div className={classnames(styles['layer'], styles['background-layer'])}>
                        <img className={styles['image']} src={metaItemContent?.background} />
                    </div>
                    :
                    null
            }
            {
                videoLoading && !error && !preparation ?
                    <Buffering
                        ref={bufferingRef}
                        className={classnames(styles['layer'], styles['buffering-layer'])}
                        logo={metaItemContent?.logo}
                        progress={statistics.progress}
                        torrent={typeof statistics.infoHash === 'string'}
                        peers={statistics.peers}
                        speed={statistics.speed}
                        dead={deadSource}
                        statistics={loadingStatisticsEnabled && statisticsMenuAvailable && statistics.infoHash !== null ? statistics : null}
                    />
                    :
                    null
            }
            <PreparationNotice status={preparation} t={t} />
            {
                error !== null ?
                    <Error
                        ref={errorRef}
                        className={classnames(styles['layer'], styles['error-layer'])}
                        stream={video.state.stream}
                        {...error}
                        message={isTorrent && streamingServerOffline
                            ? t('SETTINGS_SERVER_UNAVAILABLE')
                            : t('PLAYER_VIDEO_ERROR_' + error.code, { defaultValue: error.message })}
                    />
                    :
                    null
            }
            {
                menusOpen ?
                    <div className={styles['layer']} />
                    :
                    null
            }
            {
                video.state.volume !== null && overlayHidden ?
                    <VolumeChangeIndicator
                        muted={video.state.muted}
                        volume={video.state.volume}
                    />
                    :
                    null
            }
            {
                pauseInfoVisible ?
                    <PauseInfo
                        companion={companionServiceUrl(streamingServer.selected?.transportUrl ?? null)}
                        media={streamMediaUrl(player.selected?.stream, streamingServer.selected?.transportUrl)}
                        className={classnames(styles['layer'], styles['pause-info-layer'])}
                        metaItem={metaItemContent}
                        videoId={player.selected?.streamRequest?.path?.id ?? null}
                        subtitlesUrl={(extraSubtitleTracks || []).find((track) => track.id === selectedExtraSubtitleTrackId)?.url ?? null}
                        timeMs={Number.isFinite(video.state.time) ? video.state.time : null}
                        dubbed={isDubbedAudio(
                            (Array.isArray(video.state.audioTracks) ? video.state.audioTracks.find(({ id }) => id === video.state.selectedAudioTrackId) : null)?.lang,
                            [player.selected?.stream?.name, player.selected?.stream?.title, player.selected?.stream?.description].filter(Boolean).join(' ')
                        )}
                    />
                    :
                    null
            }
            <ContextMenu on={pip.window === null ? [video.containerRef, bufferingRef, errorRef] : [bufferingRef, errorRef]} autoClose>
                <OptionsMenu
                    className={classnames(styles['layer'], styles['menu-layer'])}
                    stream={player?.selected?.stream}
                    video={video}
                    playbackDevices={playbackDevices}
                    extraSubtitlesTracks={extraSubtitleTracks}
                    selectedExtraSubtitlesTrackId={selectedExtraSubtitleTrackId}
                    downloadItem={downloadItem}
                    onDownload={canAddDownload && player.selected?.streamRequest && player.selected?.metaRequest ? onDownload : null}
                    onToggleDownload={toggleDownload}
                />
            </ContextMenu>
            <PlayerNavBar
                className={classnames(styles['layer'], styles['nav-bar-layer'])}
                title={player.title !== null ? player.title : ''}
                hdrInfo={video.state.hdrInfo}
                showClock={settings.showClockInPlayer}
                onMouseDown={onBarMouseDown}
            />
            {
                // TV: the side tab is for a pointer (the remote never reached
                // it); Info opens the details there.
                player.metaItem?.type === 'Ready' && !isTV ?
                    <SideDrawerButton
                        className={classnames(styles['layer'], styles['side-drawer-button-layer'], { [styles['hidden']]: sideDrawerOpen })}
                        onClick={toggleSideDrawer}
                    />
                    :
                    null
            }
            <ExtensionButtons className={classnames(styles['layer'], styles['extension-buttons-layer'])} />
            {
                // Watch party outside the theater: a small badge says the room is on.
                partyRoom !== null && !theaterActive ?
                    <div className={classnames(styles['layer'], styles['party-badge-layer'], styles[`party-${watchParty.status}`])} role={'status'}>
                        <span className={styles['party-badge-dot']} />
                        {`${t('QUICK_MENU_WATCH_PARTY')} · ${partyRoom}${watchParty.status === 'on' ? ` · ${watchParty.members.length}` : ''}`}
                    </div>
                    :
                    null
            }
            {
                pip.window !== null ?
                    <PictureInPictureWindow
                        className={classnames(styles['player-container'], { [styles['overlayHidden']]: overlayHidden })}
                        videoClassName={classnames(styles['layer'], videoStyles['video-container'])}
                        pictureInPictureWindow={pip.window}
                        videoRef={video.containerRef}
                        onVideoClick={onVideoClick}
                    />
                    :
                    null
            }
            <ControlBar
                key={pip.window === null ? 'page' : 'picture-in-picture'}
                ref={controlBarRef}
                container={pip.window?.document.body}
                className={classnames(styles['layer'], styles['control-bar-layer'])}
                paused={video.state.paused}
                time={keyboardSeekTime ?? video.state.time}
                duration={video.state.duration}
                buffered={video.state.buffered}
                volume={video.state.volume}
                muted={video.state.muted}
                playbackSpeed={video.state.playbackSpeed}
                pictureInPicture={pip.active}
                pictureInPictureSupported={pip.supported}
                subtitlesTracks={allSubtitleTracks}
                subtitlesMenuAvailable={aiSubtitlesAvailable || video.state.stream !== null}
                subtitlesLoading={subtitlesLoading}
                audioTracks={video.state.audioTracks}
                metaItem={player.metaItem}
                nextVideo={isEpg ? null : player.nextVideo}
                stream={player.selected !== null ? player.selected.stream : null}
                streamingServerUrl={streamingServer.baseUrl && !casting ? streamingServer.selected?.transportUrl ?? null : null}
                keyboardSeekTime={keyboardSeekTime}
                keyboardSeekStep={settings.seekTimeDuration}
                onSceneSelected={onSceneSelected}
                sceneMomentRef={sceneMomentRef}
                overlayHidden={overlayHidden}
                minimal={cinemaMode}
                introOutro={introOutro}
                statisticsAvailable={statisticsMenuAvailable}
                onPlayRequested={onPlayRequested}
                onPauseRequested={onPauseRequested}
                onNextVideoRequested={onNextVideoRequested}
                onMuteRequested={onMuteRequested}
                onUnmuteRequested={onUnmuteRequested}
                onVolumeChangeRequested={onVolumeChangeRequested}
                onSeekRequested={onSeekRequested}
                onToggleOptionsMenu={toggleOptionsMenu}
                shellCastSupported={shellCastSupported}
                onToggleCastDevicesMenu={toggleCastDevicesMenu}
                onToggleSubtitlesMenu={toggleSubtitlesMenu}
                onToggleAudioMenu={toggleAudioMenu}
                onToggleSpeedMenu={toggleSpeedMenu}
                videoScale={video.state.videoScale}
                videoScaleLabel={VIDEO_SCALE_LABELS[video.state.videoScale || 'contain']}
                live={livePlayback}
                liveTiming={video.state.live}
                seekable={canSeek}
                buffering={video.state.buffering || !video.state.loaded}
                onVideoScaleChanged={onVideoScaleChanged}
                onToggleStatisticsMenu={toggleStatisticsMenu}
                onTogglePictureInPicture={pip.toggle}
                menusHidden={pip.window !== null}
                onToggleSideDrawer={toggleSideDrawer}
                buttonsMenuOpen={buttonsMenuOpen}
                onToggleButtonsMenu={toggleButtonsMenu}
                onToggleQuickMenu={toggleQuickMenu}
                onMiniPlayerRequested={miniPlayerSupported ? onMiniPlayerRequested : null}
                onCloseButtonsMenu={closeButtonsMenu}
                onMouseDown={onBarMouseDown}
                onTouchEnd={onContainerMouseLeave}
            />
            <Indicator
                className={classnames(styles['layer'], styles['indicator-layer'])}
                videoState={video.state}
                disabled={subtitlesMenuOpen || speedMenuOpen}
            />
            {
                nextVideoPopupOpen ?
                    <NextVideoPopup
                        className={classnames(styles['layer'], styles['menu-layer'])}
                        metaItem={metaItemContent}
                        nextVideo={upcomingVideo}
                        isEpg={isEpg}
                        onDismiss={onDismissNextVideoPopup}
                        onNextVideoRequested={isEpg ? undefined : onNextVideoRequested}
                    />
                    :
                    null
            }
            {
                introOutroPopupOpen ?
                    <IntroOutroPopup
                        className={classnames(styles['layer'], styles['intro-outro-layer'])}
                        onClick={onIntroOutroButtonClicked}
                        onDismiss={onDismissIntroOutroPopup}
                        type={skipIntroOutroType}
                    />
                    :
                    null
            }
            <Transition when={statisticsMenuOpen} name={'fade'}>
                <StatisticsMenu
                    className={classnames(styles['layer'], styles['menu-layer'])}
                    {...statistics}
                    infoHash={streamingServer?.statistics?.type !== 'Err' ? statistics.infoHash : null}
                    sections={technicalSections}
                    loading={mediaInfo.loading}
                />
            </Transition>
            <Transition when={castDevicesMenuOpen} name={'fade'}>
                <CastDevicesMenu
                    className={classnames(styles['layer'], styles['menu-layer'])}
                    devices={castDevices}
                    loading={castDevicesLoading}
                    onDeviceSelected={onCastDeviceSelected}
                />
            </Transition>
            <Transition when={sideDrawerOpen} name={'slide-left'}>
                <SideDrawer
                    className={classnames(styles['layer'], styles['side-drawer-layer'])}
                    metaItem={metaItemContent}
                    seriesInfo={player.seriesInfo}
                    isEpg={isEpg}
                    closeSideDrawer={closeSideDrawer}
                    selected={player.selected?.streamRequest?.path?.id}
                />
            </Transition>
            <Transition when={subtitlesMenuOpen && !subtitlesSheet} name={subtitlesPanel ? 'slide-left' : 'fade'}>
                <SubtitlesMenu
                    onLanguageRequested={requestLanguage}
                    className={classnames(styles['layer'], subtitlesPanel ? styles['side-drawer-layer'] : styles['menu-layer'])}
                    layout={subtitlesPanel ? 'panel' : null}
                    onClose={closeSubtitlesMenu}
                    {...subtitlesMenuProps}
                    aiSubtitles={aiSubtitles}
                    onLoadFile={onLoadSubtitlesFile}
                    onLoadUrl={onLoadSubtitlesUrl}
                />
            </Transition>
            <BottomSheet
                className={styles['subtitles-sheet']}
                title={t('SUBTITLES')}
                show={subtitlesMenuOpen && subtitlesSheet}
                onCloseRequest={closeSubtitlesMenu}
                closeOnContentClick={false}
            >
                <SubtitlesMenu
                    onLanguageRequested={requestLanguage}
                    layout={'sheet'}
                    {...subtitlesMenuProps}
                    aiSubtitles={aiSubtitles}
                    onLoadFile={onLoadSubtitlesFile}
                    onLoadUrl={onLoadSubtitlesUrl}
                />
            </BottomSheet>
            <Transition when={audioMenuOpen} name={'fade'}>
                <AudioMenu
                    className={classnames(styles['layer'], styles['menu-layer'])}
                    audioTracks={video.state.audioTracks}
                    selectedAudioTrackId={video.state.selectedAudioTrackId}
                    pendingAudioTrackId={pendingAudioTrackId}
                    onAudioTrackSelected={onAudioTrackSelected}
                    audioOutput={audioOutput}
                    audioDelay={audioDelay}
                    onAudioDelayChanged={onAudioDelayChanged}
                />
            </Transition>
            <Transition when={quickMenuOpen} name={'fade'}>
                <QuickMenu
                    className={classnames(styles['layer'], styles['menu-layer'])}
                    open={quickMenuOpen}
                    state={quickMenuState}
                    onAction={onQuickMenuAction}
                    onClose={closeQuickMenu}
                />
            </Transition>
            <Transition when={speedMenuOpen} name={'fade'}>
                <SpeedMenu
                    className={classnames(styles['layer'], styles['menu-layer'])}
                    playbackSpeed={video.state.playbackSpeed}
                    onPlaybackSpeedChanged={onPlaybackSpeedChanged}
                />
            </Transition>
            <Transition when={optionsMenuOpen} name={'fade'}>
                <OptionsMenu
                    className={classnames(styles['layer'], styles['menu-layer'])}
                    container={pip.window?.document.body}
                    stream={player.selected?.stream}
                    video={video}
                    playbackDevices={playbackDevices}
                    extraSubtitlesTracks={extraSubtitleTracks}
                    selectedExtraSubtitlesTrackId={selectedExtraSubtitleTrackId}
                    downloadItem={downloadItem}
                    onDownload={canAddDownload && player.selected?.streamRequest && player.selected?.metaRequest ? onDownload : null}
                    onToggleDownload={toggleDownload}
                />
            </Transition>
            <Transition when={liveSyncMenuOpen} name={'fade'}>
                <LiveSyncSubtitlesModal
                    {...liveSyncMenuProps}
                    onClose={closeLiveSyncMenu}
                />
            </Transition>
            {
                compact ?
                    <MiniPlayerOverlay
                        className={classnames(styles['layer'], styles['mini-overlay-layer'])}
                        mode={minimized ? 'mini' : 'pip'}
                        title={player.title !== null ? player.title : ''}
                        paused={video.state.paused}
                        time={video.state.time}
                        duration={video.state.duration}
                        onPlayRequested={onPlayRequested}
                        onPauseRequested={onPauseRequested}
                        onExpand={minimized ? miniPlayer.expand : pip.toggle}
                        onClose={minimized ? miniPlayer.close : undefined}
                    />
                    :
                    null
            }
            {/* Last, so it is above the pause screen and the menus. */}
            {
                partyRoom !== null && partyInviteOpen ?
                    <PartyInvite
                        className={styles['layer']}
                        room={partyRoom}
                        serviceUrl={watchParty.companionUrl ?? undefined}
                        meta={partyMeta}
                        onClose={closePartyInvite}
                    />
                    :
                    null
            }
        </div>
    );
};

const PlayerFallback = () => (
    <div className={classnames(styles['player-container'])} />
);

module.exports = withCoreSuspender(Player, PlayerFallback);
