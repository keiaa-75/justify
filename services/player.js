// the YouTube player. It knows nothing about the rest of the page:
// the app hands it a container and some callbacks through initPlayer().
//
// one player is reused for the whole session, so hiding its container never interrupts audio

const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 };

let options = null;
let currentEpisode = null;
let player = null;
let playerReady = false;
let queuedVideoId = null;
let progressPoll = null;
let apiPromise = null;

// call once, before playing anything
//   container                           element that holds the video
//   onPlayingChange(isPlaying)          playback started or stopped
//   onProgress(currentSec, durationSec) the playback position moved
//   onEnded()                           the video finished
export function initPlayer(settings) {
    options = settings;
}

export function loadYouTubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;

    apiPromise = new Promise((resolve) => {
        window.onYouTubeIframeAPIReady = () => resolve(window.YT);

        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.addEventListener("error", () => {
            tag.remove();
            apiPromise = null;
            resolve(null);
        });
        document.head.appendChild(tag);
    });

    return apiPromise;
}

export async function playEpisode(ep) {
    currentEpisode = ep;
    const videoId = videoIdOf(ep);
    const YT = await loadYouTubeApi();

    if (!YT) {
        showVideoError();
        return;
    }

    // another episode was chosen while the api was loading
    if (currentEpisode !== ep) return;

    if (player) {
        if (playerReady) {
            player.loadVideoById(videoId);
        } else {
            queuedVideoId = videoId;
        }
        return;
    }

    const mount = document.createElement("div");
    options.container.replaceChildren(mount);

    player = new YT.Player(mount, {
        videoId,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
            onReady: handlePlayerReady,
            onStateChange: handlePlayerStateChange
        }
    });
}

// reports whether the player is currently playing or buffering
export function playerIsPlaying() {
    return playerReady && player && (player.getPlayerState() === YT_STATE.PLAYING || player.getPlayerState() === YT_STATE.BUFFERING);
}

// pauses a playing video, otherwise plays it
export function togglePlayer() {
    if (!playerReady) return;

    if (player.getPlayerState() === YT_STATE.PLAYING) {
        player.pauseVideo();
    } else {
        player.playVideo();
    }
}

// the video id is read from the end of the embed url
function videoIdOf(ep) {
    return new URL(ep.embedUrl).pathname.split("/").filter(Boolean).pop();
}

function showVideoError() {
    const message = document.createElement("p");
    message.className = "ev-video-error";
    message.textContent = "The video player couldn't load. Check your connection and try again.";
    options.container.replaceChildren(message);
}

function handlePlayerReady() {
    playerReady = true;
    if (queuedVideoId) {
        player.loadVideoById(queuedVideoId);
        queuedVideoId = null;
    }
}

function handlePlayerStateChange(event) {
    const state = event.data;

    options.onPlayingChange(state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING);

    if (state === YT_STATE.PLAYING) {
        startProgressPoll();
    } else {
        stopProgressPoll();
        reportProgress();
    }

    if (state === YT_STATE.ENDED) {
        options.onEnded();
    }
}

function startProgressPoll() {
    stopProgressPoll();
    progressPoll = setInterval(reportProgress, 500);
    reportProgress();
}

function stopProgressPoll() {
    clearInterval(progressPoll);
    progressPoll = null;
}

function reportProgress() {
    if (!playerReady || !currentEpisode) return;
    const duration = player.getDuration() || currentEpisode.durationSeconds;
    options.onProgress(player.getCurrentTime() || 0, duration);
}
