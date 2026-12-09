import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, } from 'react';
import { audioRepository } from '@/data/audio/audioRepository';
import { quranRepository } from '@/data/quran';
import { usePreferences } from './PreferencesProvider';
const PlayerContext = createContext(null);
const toTrack = (surah, ayahNumber) => ({
    kind: ayahNumber === null ? 'surah' : 'ayah',
    surahNumber: surah.number,
    surahName: surah.name,
    surahEnglishName: surah.englishName,
    ayahCount: surah.numberOfAyahs,
    ayahNumber,
});
export function PlayerProvider({ children }) {
    const { reciterId, setReciterId } = usePreferences();
    const [audio] = useState(() => {
        const element = new Audio();
        element.preload = 'metadata';
        return element;
    });
    const [track, setTrack] = useState(null);
    const [status, setStatus] = useState('idle');
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolumeState] = useState(0.9);
    // Latest values for event handlers registered once.
    const trackRef = useRef(null);
    const reciterRef = useRef(reciterId);
    const pendingSeekRef = useRef(null);
    trackRef.current = track;
    reciterRef.current = reciterId;
    useEffect(() => {
        audio.volume = volume;
    }, [audio, volume]);
    /** Point the audio element at the right file for a track and start it. */
    const load = useCallback((nextTrack, autoplay) => {
        const src = nextTrack.kind === 'surah'
            ? audioRepository.getSurahAudioUrl(reciterRef.current, nextTrack.surahNumber)
            : audioRepository.getAyahAudioUrl(reciterRef.current, nextTrack.surahNumber, nextTrack.ayahNumber ?? 1);
        setTrack(nextTrack);
        setCurrentTime(0);
        setDuration(0);
        setStatus(autoplay ? 'loading' : 'paused');
        audio.src = src;
        audio.load();
        if (autoplay) {
            const promise = audio.play();
            if (promise)
                promise.catch(() => setStatus('error'));
        }
    }, [audio]);
    const playAyahAt = useCallback((base, ayahNumber) => {
        load({ ...base, kind: 'ayah', ayahNumber }, true);
    }, [load]);
    const endedRef = useRef(() => { });
    endedRef.current = () => {
        const current = trackRef.current;
        if (!current)
            return;
        if (current.kind === 'ayah' && current.ayahNumber !== null && current.ayahNumber < current.ayahCount) {
            playAyahAt(current, current.ayahNumber + 1);
            return;
        }
        setStatus('idle');
    };
    // Wire the audio element once.
    useEffect(() => {
        const onTime = () => setCurrentTime(audio.currentTime);
        const onMeta = () => {
            setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
            if (pendingSeekRef.current !== null) {
                audio.currentTime = pendingSeekRef.current;
                pendingSeekRef.current = null;
            }
        };
        const onPlaying = () => setStatus('playing');
        const onPause = () => setStatus((s) => (s === 'error' || s === 'idle' ? s : 'paused'));
        const onWaiting = () => setStatus((s) => (s === 'playing' ? 'loading' : s));
        const onError = () => {
            if (audio.src)
                setStatus('error');
        };
        const onEnded = () => endedRef.current();
        audio.addEventListener('timeupdate', onTime);
        audio.addEventListener('loadedmetadata', onMeta);
        audio.addEventListener('playing', onPlaying);
        audio.addEventListener('pause', onPause);
        audio.addEventListener('waiting', onWaiting);
        audio.addEventListener('error', onError);
        audio.addEventListener('ended', onEnded);
        return () => {
            audio.removeEventListener('timeupdate', onTime);
            audio.removeEventListener('loadedmetadata', onMeta);
            audio.removeEventListener('playing', onPlaying);
            audio.removeEventListener('pause', onPause);
            audio.removeEventListener('waiting', onWaiting);
            audio.removeEventListener('error', onError);
            audio.removeEventListener('ended', onEnded);
        };
    }, [audio]);
    const playSurah = useCallback((surah, startAyah) => {
        load(toTrack(surah, startAyah ?? null), true);
    }, [load]);
    const playAyah = useCallback((surah, ayahNumber) => {
        load(toTrack(surah, ayahNumber), true);
    }, [load]);
    const playSurahNumber = useCallback(async (surahNumber) => {
        if (surahNumber < 1 || surahNumber > 114)
            return;
        const surah = await quranRepository.getSurah(surahNumber);
        load(toTrack(surah, null), true);
    }, [load]);
    const toggle = useCallback(() => {
        const current = trackRef.current;
        if (!current)
            return;
        if (status === 'playing') {
            audio.pause();
            return;
        }
        if (status === 'error') {
            load(current, true);
            return;
        }
        const promise = audio.play();
        if (promise)
            promise.catch(() => setStatus('error'));
    }, [audio, load, status]);
    const next = useCallback(() => {
        const current = trackRef.current;
        if (!current)
            return;
        if (current.kind === 'ayah' && current.ayahNumber !== null) {
            if (current.ayahNumber < current.ayahCount)
                playAyahAt(current, current.ayahNumber + 1);
            else
                setStatus('idle');
            return;
        }
        void playSurahNumber(current.surahNumber + 1);
    }, [playAyahAt, playSurahNumber]);
    const previous = useCallback(() => {
        const current = trackRef.current;
        if (!current)
            return;
        if (current.kind === 'ayah' && current.ayahNumber !== null) {
            if (current.ayahNumber > 1)
                playAyahAt(current, current.ayahNumber - 1);
            return;
        }
        void playSurahNumber(current.surahNumber - 1);
    }, [playAyahAt, playSurahNumber]);
    const seek = useCallback((seconds) => {
        if (!Number.isFinite(seconds))
            return;
        audio.currentTime = seconds;
        setCurrentTime(seconds);
    }, [audio]);
    const setVolume = useCallback((nextVolume) => {
        const clamped = Math.min(1, Math.max(0, nextVolume));
        setVolumeState(clamped);
        audio.volume = clamped;
    }, [audio]);
    const setReciter = useCallback((nextReciterId) => {
        setReciterId(nextReciterId);
        reciterRef.current = nextReciterId;
        const current = trackRef.current;
        if (!current)
            return;
        const resumeAt = audio.currentTime;
        const wasPlaying = !audio.paused;
        if (current.kind === 'surah' && resumeAt > 1)
            pendingSeekRef.current = resumeAt;
        load(current, wasPlaying);
    }, [audio, load, setReciterId]);
    const stop = useCallback(() => {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        setTrack(null);
        setStatus('idle');
        setCurrentTime(0);
        setDuration(0);
    }, [audio]);
    const value = useMemo(() => ({
        track,
        status,
        currentTime,
        duration,
        volume,
        reciterId,
        isPlaying: status === 'playing' || status === 'loading',
        playSurah,
        playSurahNumber,
        playAyah,
        toggle,
        next,
        previous,
        seek,
        setVolume,
        setReciter,
        stop,
    }), [
        track,
        status,
        currentTime,
        duration,
        volume,
        reciterId,
        playSurah,
        playSurahNumber,
        playAyah,
        toggle,
        next,
        previous,
        seek,
        setVolume,
        setReciter,
        stop,
    ]);
    return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}
export function usePlayer() {
    const context = useContext(PlayerContext);
    if (!context)
        throw new Error('usePlayer must be used inside <PlayerProvider>');
    return context;
}
