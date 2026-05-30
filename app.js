// DOM Elements
const nameInput = document.getElementById('nameInput');
const drawDisplay = document.getElementById('drawDisplay');
const drawBtn = document.getElementById('drawBtn');
const excludeCheckbox = document.getElementById('excludeSelected');
const totalCountSpan = document.getElementById('totalCount');
const timerDisplay = document.getElementById('timerDisplay');
const timerSection = document.getElementById('timerSection');

// State variables
let timerInterval = null;
let timeLeft = 0;
let audioCtx = null;
let isDrawing = false;

// Initialize Local Storage data
window.onload = () => {
    const savedNames = localStorage.getItem('yagsaNames');
    if (savedNames) {
        nameInput.value = savedNames;
    }
    updateCount();
};

// Listeners
nameInput.addEventListener('input', () => {
    updateCount();
    localStorage.setItem('yagsaNames', nameInput.value);
});

function getNamesList() {
    const rawText = nameInput.value;
    // Split by comma or newline, trim whitespace, remove empty
    return rawText.split(/[\n,]+/).map(name => name.trim()).filter(name => name.length > 0);
}

function updateCount() {
    const list = getNamesList();
    totalCountSpan.textContent = list.length;
}

// ----------------------
// Drawing Logic
// ----------------------
function startDraw() {
    if (isDrawing) return;
    
    const names = getNamesList();
    if (names.length === 0) {
        alert("명단을 입력해주세요!");
        return;
    }

    isDrawing = true;
    drawBtn.disabled = true;
    drawDisplay.classList.remove('winner');
    drawDisplay.classList.add('rolling');

    // Play a small sound effect for rolling
    playClickSound();

    let rollCount = 0;
    const maxRolls = 20; // 2 seconds if 100ms interval
    
    const rollInterval = setInterval(() => {
        const randomIndex = Math.floor(Math.random() * names.length);
        drawDisplay.textContent = names[randomIndex];
        rollCount++;

        // Play click sound on each roll
        if(rollCount % 3 === 0) playClickSound();

        if (rollCount >= maxRolls) {
            clearInterval(rollInterval);
            finishDraw(names);
        }
    }, 100);
}

function finishDraw(names) {
    const winnerIndex = Math.floor(Math.random() * names.length);
    const winner = names[winnerIndex];
    
    drawDisplay.classList.remove('rolling');
    drawDisplay.textContent = winner;
    
    // Trigger CSS reflow for animation
    void drawDisplay.offsetWidth;
    drawDisplay.classList.add('winner');
    
    playWinnerSound();

    // Remove if checked
    if (excludeCheckbox.checked) {
        names.splice(winnerIndex, 1);
        nameInput.value = names.join(', ');
        updateCount();
        localStorage.setItem('yagsaNames', nameInput.value);
    }

    isDrawing = false;
    drawBtn.disabled = false;
}

// ----------------------
// Timer Logic
// ----------------------
function startTimer(minutes) {
    initAudio(); // Ensure audio context is ready
    stopTimer();
    timeLeft = minutes * 60;
    updateTimerDisplay();
    
    timerSection.classList.remove('alert');

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();

        if (timeLeft <= 0) {
            stopTimer();
            timerSection.classList.add('alert');
            playAlarmSound();
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    timerSection.classList.remove('alert');
}

function updateTimerDisplay() {
    const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const s = (timeLeft % 60).toString().padStart(2, '0');
    timerDisplay.textContent = `${m}:${s}`;
}

// ----------------------
// Audio System
// ----------------------
function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// Ensure audio context starts on first interaction
document.body.addEventListener('click', initAudio, { once: true });

function createOscillator(freq, type, duration, vol=0.1) {
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function playClickSound() {
    createOscillator(600, 'sine', 0.05, 0.02);
}

function playWinnerSound() {
    createOscillator(880, 'sine', 0.1, 0.1); // A5
    setTimeout(() => createOscillator(1108.73, 'sine', 0.3, 0.1), 100); // C#6
    setTimeout(() => createOscillator(1318.51, 'sine', 0.6, 0.15), 200); // E6
}

function playAlarmSound() {
    if (!audioCtx) initAudio();
    
    // Play 3 short loud beeps
    const beepTime = 0.5;
    for(let i=0; i<3; i++) {
        setTimeout(() => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(800, audioCtx.currentTime);
            
            gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + beepTime);
            
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.start();
            osc.stop(audioCtx.currentTime + beepTime);
        }, i * 600);
    }
}
