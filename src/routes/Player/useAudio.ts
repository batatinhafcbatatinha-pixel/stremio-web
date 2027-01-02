// Copyright (C) 2017-2026 Smart code 203358507

import { useCallback, useEffect, useRef, useState } from 'react';
import { languages } from 'stremio/common';
const { languageAlias } = require('./subtitleLanguage');
const { seriesIdOf, getSeriesPreferences, setSeriesPreference } = require('./seriesPreferences');

type Args = {
    player: Player,
    video: {
        state: {
            stream: unknown | null,
            audioTracks: AudioTrack[],
            selectedAudioTrackId: string | null,
            pendingAudioTrackId: string | null,
        },
        setAudioTrack: (id: string) => void,
    },
    settings: Settings,
    streamStateChanged: (state: Partial<StreamState>) => void,
};

const normalizeLanguage = (language?: string | null) => {
    if (!language) {
        return undefined;
    }

    const value = language.trim();
    return languageAlias(value) ?? (languages.find(value) ?? languages.find(value.toLowerCase()))?.code;
};

const findPreferredTrack = (
    tracks: AudioTrack[],
    selectedId: string | null,
    savedTrack: AudioTrackState | undefined,
    globalLanguage: string | null,
    seriesLanguage: string | null = null,
    secondaryLanguage: string | null = null,
) => {
    const preferredLanguage = normalizeLanguage(savedTrack?.language);
    const saved = tracks.find((track) => track.id === savedTrack?.id);

    if (saved && (!preferredLanguage || normalizeLanguage(saved.lang) === preferredLanguage)) {
        return saved;
    }

    const selected = tracks.find((track) => track.id === selectedId);
    const languageOrder = [preferredLanguage, normalizeLanguage(seriesLanguage), normalizeLanguage(globalLanguage), normalizeLanguage(secondaryLanguage)];
    for (const language of languageOrder) {
        if (!language) {
            continue;
        }

        const track = selected && normalizeLanguage(selected.lang) === language ?
            selected
            :
            tracks.find((track) => normalizeLanguage(track.lang) === language);
        if (track) {
            return track;
        }
    }

    return undefined;
};

const useAudio = ({ player, video, settings, streamStateChanged }: Args) => {
    const videoRef = useRef(video);
    const trackSelectionLocked = useRef(false);
    const appliedTrack = useRef<string | null>(null);
    const [requestedTrack, setRequestedTrack] = useState<AudioTrack | null>(null);
    const { selectedAudioTrackId, pendingAudioTrackId } = video.state;

    videoRef.current = video;

    const selectTrack = useCallback((id: string) => {
        const currentVideo = videoRef.current;
        const track = currentVideo.state.audioTracks.find((track) => track.id === id);
        if (!track) {
            return;
        }

        trackSelectionLocked.current = true;
        appliedTrack.current = id;
        currentVideo.setAudioTrack(id);
        setRequestedTrack(track);
    }, []);

    useEffect(() => {
        trackSelectionLocked.current = false;
        appliedTrack.current = null;
        setRequestedTrack(null);
    }, [video.state.stream]);

    useEffect(() => {
        if (!requestedTrack || pendingAudioTrackId || selectedAudioTrackId !== requestedTrack.id) {
            return;
        }

        const language = normalizeLanguage(requestedTrack.lang);
        streamStateChanged({ audioTrack: { id: requestedTrack.id, ...(language ? { language } : {}) } });
        if (language) setSeriesPreference(seriesIdOf(player), 'audio', language);
        setRequestedTrack(null);
    }, [requestedTrack, pendingAudioTrackId, selectedAudioTrackId, streamStateChanged, player]);

    useEffect(() => {
        if (trackSelectionLocked.current || video.state.stream === null) {
            return;
        }

        const track = findPreferredTrack(
            video.state.audioTracks,
            video.state.selectedAudioTrackId,
            player.streamState?.audioTrack,
            settings.audioLanguage,
            getSeriesPreferences(seriesIdOf(player)).audio ?? null,
            settings.secondaryAudioLanguage ?? null,
        );
        if (!track) {
            appliedTrack.current = null;
            return;
        }

        if (appliedTrack.current === track.id) {
            return;
        }

        videoRef.current.setAudioTrack(track.id);
        appliedTrack.current = track.id;
    }, [
        player.streamState,
        settings.audioLanguage,
        settings.secondaryAudioLanguage,
        video.state.audioTracks,
        video.state.selectedAudioTrackId,
        video.state.stream,
    ]);

    return { selectTrack, pendingAudioTrackId: requestedTrack && pendingAudioTrackId };
};

export default useAudio;
