// script.js

const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const skipBtn = document.getElementById('skip-btn');
const activeControls = document.getElementById('active-controls');
const usernameInput = document.getElementById('username');
const statusBadge = document.getElementById('status-badge');
const onlineCountEl = document.getElementById('online-count');
const peerInfo = document.getElementById('peer-info');
const peerNameEl = document.getElementById('peer-name');
const searchingLoader = document.getElementById('searching-loader');

// New UI Elements
const callInterface = document.getElementById('call-interface');
const localNameDisplay = document.getElementById('local-name-display');
const remoteNameDisplay = document.getElementById('remote-name-display');
const remoteInitials = document.getElementById('remote-initials');
const localRing = document.getElementById('local-ring');
const remoteRing = document.getElementById('remote-ring');
const localAvatarCircle = document.getElementById('local-avatar-circle');
const remoteAvatarCircle = document.getElementById('remote-avatar-circle');

// Mute Button
const muteBtn = document.getElementById('mute-btn');
let isMuted = false;

let localStream;
let peerConnection;
let userId = null;
let peerId = null;
let pollInterval;
let statsInterval;
let isInitiator = false;

// Audio Context
let audioContext;
let localAnalyser, remoteAnalyser;
let localSource, remoteSource;
let animationId;

// STUN servers for NAT traversal
const rtcConfig = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
    ]
};

// --- UI Helpers ---
function updateStatus(text, type = 'secondary') {
    if (text === 'Idle') {
        statusBadge.classList.add('d-none');
    } else {
        statusBadge.classList.remove('d-none');
        statusBadge.textContent = text;
        statusBadge.className = `badge rounded-pill px-4 py-2 bg-${type}`;
    }
}

function updateOnlineCount(count) {
    onlineCountEl.textContent = `Online Users: ${count}`;
}

function showCallInterface(show) {
    if (show) {
        callInterface.classList.remove('d-none');
        searchingLoader.classList.add('d-none'); // Hide loader
        statusBadge.classList.add('d-none'); // Hide status badge during call
    } else {
        callInterface.classList.add('d-none');
        // Remove pulse classes when call ends
        if (localAvatarCircle) localAvatarCircle.classList.remove('avatar-pulse');
        if (remoteAvatarCircle) remoteAvatarCircle.classList.remove('avatar-pulse');
    }
}

function showSearching(show) {
    if (show) {
        searchingLoader.classList.remove('d-none');
        statusBadge.classList.add('d-none'); // Hide status badge during search
    } else {
        searchingLoader.classList.add('d-none');
    }
}

// --- Audio Visualizer ---
function setupAudioAnalysis() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    // Local
    if (localStream && !localAnalyser) {
        localAnalyser = audioContext.createAnalyser();
        localAnalyser.fftSize = 32;
        localSource = audioContext.createMediaStreamSource(localStream);
        localSource.connect(localAnalyser);
    }

    // Remote (will be connected when track arrives)
    if (!remoteAnalyser) {
        remoteAnalyser = audioContext.createAnalyser();
        remoteAnalyser.fftSize = 32;
    }

    if (!animationId) {
        animateVisualizer();
    }
}

function animateVisualizer() {
    animationId = requestAnimationFrame(animateVisualizer);

    if (localAnalyser) updateVisuals(localAnalyser, localAvatarCircle);
    if (remoteAnalyser) updateVisuals(remoteAnalyser, remoteAvatarCircle);
}

function updateVisuals(analyser, avatarElement) {
    if (!avatarElement) return;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(dataArray);

    // Calculate average volume
    // Calculate average volume
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
    }
    const average = sum / dataArray.length;

    // Threshold for pulse (adjust as needed)
    const threshold = 10;

    if (average > threshold) {
        avatarElement.classList.add('avatar-pulse');
    } else {
        // Optional: Add a small delay/debounce here if it flickers too much
        avatarElement.classList.remove('avatar-pulse');
    }
}

// --- Main Logic ---

// Fetch stats periodically
function fetchStats() {
    fetch('signaling.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `action=get_stats`
    })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                updateOnlineCount(data.online_count);
            }
        })
        .catch(console.error);
}

// Initial stats and loop
fetchStats();
statsInterval = setInterval(fetchStats, 5000);

startBtn.addEventListener('click', () => {
    startChat();
});

async function startChat() {
    startBtn.disabled = true;
    usernameInput.disabled = true;
    updateStatus('Requesting Mic...', 'warning');

    try {
        // 1. Get User Media (if not already)
        if (!localStream) {
            try {
                localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
                setupAudioAnalysis(); // Start analyzing local audio immediately
            } catch (micErr) {
                console.error('Mic Error:', micErr);
                updateStatus('Error: Mic Access Denied', 'danger');
                startBtn.disabled = false;
                usernameInput.disabled = false;
                return;
            }
        }

        // 2. Register or Join Pool
        const username = usernameInput.value.trim() || 'Stranger';
        localNameDisplay.textContent = username === 'Stranger' ? 'You' : username;

        let regResponse;

        if (userId) {
            // Reuse existing user ID
            regResponse = await fetch('signaling.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `action=join_pool&user_id=${userId}&username=${encodeURIComponent(username)}`
            });
        } else {
            // Create new user
            regResponse = await fetch('signaling.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `action=register&username=${encodeURIComponent(username)}`
            });
        }

        if (!regResponse.ok) throw new Error('Server Error: ' + regResponse.statusText);

        const regData = await regResponse.json();
        if (regData.status === 'error') throw new Error(regData.message);

        if (regData.user_id) userId = regData.user_id; // Only update if returned (register)

        if (regData.online_count) updateOnlineCount(regData.online_count);

        updateStatus('Searching...', 'info');
        showSearching(true);

        // UI Updates
        startBtn.classList.add('d-none');
        usernameInput.classList.add('d-none');
        activeControls.classList.remove('d-none');

        // 3. Start Polling for Match
        startPolling();

    } catch (err) {
        console.error(err);
        updateStatus('Error: Connection Failed', 'danger');
        startBtn.disabled = false;
        usernameInput.disabled = false;
    }
}

stopBtn.addEventListener('click', () => {
    endCall(true);
});

skipBtn.addEventListener('click', () => {
    // End current call but immediately restart
    endCall(false); // false = don't reset UI completely
    startChat();
});

muteBtn.addEventListener('click', () => {
    if (localStream) {
        const audioTrack = localStream.getAudioTracks()[0];
        if (audioTrack) {
            isMuted = !isMuted;
            audioTrack.enabled = !isMuted;

            // Update UI
            if (isMuted) {
                muteBtn.innerHTML = '<i class="bi bi-mic-mute-fill"></i>';
                muteBtn.classList.add('btn-muted');
                muteBtn.classList.remove('btn-secondary');
            } else {
                muteBtn.innerHTML = '<i class="bi bi-mic-fill"></i>';
                muteBtn.classList.remove('btn-muted');
                muteBtn.classList.add('btn-secondary');
            }
        }
    }
});

function endCall(fullReset = true) {
    if (pollInterval) clearInterval(pollInterval);
    if (peerConnection) peerConnection.close();

    // Stop visualizer animation if full reset
    if (fullReset) {
        if (animationId) cancelAnimationFrame(animationId);
        animationId = null;
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
            localStream = null;
            localAnalyser = null; // Reset analyser
        }
        if (audioContext) audioContext.close().then(() => audioContext = null);

        // Reset Mute State
        isMuted = false;
        muteBtn.innerHTML = '<i class="bi bi-mic-fill"></i>';
        muteBtn.classList.remove('btn-muted');
        muteBtn.classList.add('btn-secondary');
    }

    // Notify server
    if (userId) {
        fetch('signaling.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `action=disconnect&user_id=${userId}`
        });
    }

    if (fullReset) {
        userId = null; // Only clear local userId on full stop
    }

    peerId = null;
    peerConnection = null;
    showCallInterface(false);
    showSearching(false);

    if (fullReset) {
        // Reset UI
        startBtn.classList.remove('d-none');
        usernameInput.classList.remove('d-none');
        activeControls.classList.add('d-none');
        startBtn.disabled = false;
        usernameInput.disabled = false;
        updateStatus('Idle', 'secondary');
    } else {
        // Partial reset for skip
        updateStatus('Skipping...', 'warning');
    }
}

function startPolling() {
    pollInterval = setInterval(async () => {
        if (!userId) return;

        // Check for match
        if (!peerId) {
            const response = await fetch('signaling.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `action=find_match&user_id=${userId}`
            });
            const data = await response.json();

            if (data.status === 'matched') {
                peerId = data.peer_id;
                isInitiator = data.initiator;

                // Show peer name
                const peerName = data.peer_username || 'Stranger';
                remoteNameDisplay.textContent = peerName;
                remoteInitials.textContent = peerName.substring(0, 2).toUpperCase();

                showCallInterface(true);
                updateStatus('Connecting...', 'primary');
                initializePeerConnection();
            }
        }
        // Check for signals if matched
        else {
            const response = await fetch('signaling.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `action=get_signals&user_id=${userId}`
            });
            const data = await response.json();

            if (data.signals && data.signals.length > 0) {
                data.signals.forEach(async (signal) => {
                    await handleSignal(signal);
                });
            }
        }
    }, 1500); // Poll every 1.5 seconds
}

async function initializePeerConnection() {
    peerConnection = new RTCPeerConnection(rtcConfig);

    // Add local tracks
    localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

    // Handle remote tracks
    peerConnection.ontrack = (event) => {
        const remoteStream = event.streams[0];
        const remoteAudioEl = document.getElementById('remote-audio');
        remoteAudioEl.srcObject = remoteStream;

        // Connect remote stream to analyser
        if (audioContext && remoteAnalyser) {
            remoteSource = audioContext.createMediaStreamSource(remoteStream);
            remoteSource.connect(remoteAnalyser);
            // NOTE: We must NOT connect remoteSource to destination (speakers) here 
            // because the <audio> element is already playing it. 
            // Connecting it again would cause echo/feedback or double volume.
            // The analyser is just for visualization.
        }

        updateStatus('Connected', 'success');
        statusBadge.classList.add('d-none'); // Ensure hidden
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            sendSignal('candidate', JSON.stringify(event.candidate));
        }
    };

    // Connection state changes
    peerConnection.onconnectionstatechange = () => {
        if (peerConnection.connectionState === 'disconnected') {
            updateStatus('Peer Disconnected', 'warning');
            setTimeout(() => endCall(true), 2000);
        }
    };

    // Create Offer if initiator
    if (isInitiator) {
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        sendSignal('offer', JSON.stringify(offer));
    }
}

async function handleSignal(signal) {
    const signalData = JSON.parse(signal.data);

    if (signal.type === 'offer') {
        if (!peerConnection) initializePeerConnection();
        await peerConnection.setRemoteDescription(new RTCSessionDescription(signalData));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        sendSignal('answer', JSON.stringify(answer));
    }
    else if (signal.type === 'answer') {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(signalData));
    }
    else if (signal.type === 'candidate') {
        try {
            await peerConnection.addIceCandidate(new RTCIceCandidate(signalData));
        } catch (e) {
            console.error('Error adding received ice candidate', e);
        }
    }
}

function sendSignal(type, data) {
    fetch('signaling.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `action=send_signal&user_id=${userId}&receiver_id=${peerId}&type=${type}&data=${encodeURIComponent(data)}`
    });
}
