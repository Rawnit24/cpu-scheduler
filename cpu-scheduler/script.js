/**
 * CPU Scheduler Simulator - Interactive Game Version
 * Fixed and simplified implementation
 */

// Global state management
let state = {
    processes: [],
    algorithm: 'fcfs',
    gameMode: 'practice',
    isRunning: false,
    isPaused: false,
    currentTime: 0,
    score: 0,
    totalDecisions: 0,
    correctDecisions: 0,
    timer: null,
    timerDuration: 5,
    timerRemaining: 5,
    results: [],
    ganttChart: [],
    metrics: {
        avgWaitingTime: 0,
        avgTurnaroundTime: 0,
        rank: ''
    },
    rrQueue: [] // Round Robin queue
};

// DOM Elements
const elements = {
    algorithmSelect: document.getElementById('algorithm-select'),
    gameModeSelect: document.getElementById('game-mode-select'),
    generateBtn: document.getElementById('generate-btn'),
    startBtn: document.getElementById('start-btn'),
    restartBtn: document.getElementById('restart-btn'),
    processesBody: document.getElementById('processes-body'),
    resultsBody: document.getElementById('results-body'),
    readyQueue: document.getElementById('ready-queue'),
    runningProcess: document.getElementById('running-process'),
    ganttChart: document.getElementById('gantt-chart'),
    scoreDisplay: document.getElementById('score-display'),
    timeDisplay: document.getElementById('time-display'),
    timerText: document.getElementById('timer-text'),
    timerProgress: document.querySelector('.timer-progress'),
    accuracyDisplay: document.getElementById('accuracy-display'),
    avgWaitingTime: document.getElementById('avg-waiting-time'),
    avgTurnaroundTime: document.getElementById('avg-turnaround-time'),
    score: document.getElementById('score')
};

// Audio context for sound effects
let audioContext;

/**
 * Initialize the application
 */
function init() {
    // Set up event listeners
    elements.algorithmSelect.addEventListener('change', (e) => {
        state.algorithm = e.target.value;
        updateUI();
    });
    
    elements.gameModeSelect.addEventListener('change', (e) => {
        state.gameMode = e.target.value;
        updateUI();
    });
    
    elements.generateBtn.addEventListener('click', generateAndDisplayProcesses);
    elements.startBtn.addEventListener('click', startGame);
    elements.restartBtn.addEventListener('click', restartGame);
    
    // Initialize UI
    updateUI();
    
    // Initialize audio context on first user interaction
    document.addEventListener('click', initAudio, { once: true });
}

/**
 * Initialize Web Audio API for sound effects
 */
function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
        console.log('Web Audio API not supported');
    }
}

/**
 * Generate random processes
 */
function generateProcesses() {
    const numProcesses = Math.floor(Math.random() * 3) + 4; // 4-6 processes
    const processes = [];
    
    for (let i = 1; i <= numProcesses; i++) {
        const arrivalTime = Math.floor(Math.random() * 6); // 0-5
        const burstTime = Math.floor(Math.random() * 10) + 1; // 1-10
        
        processes.push({
            id: `P${i}`,
            arrivalTime: arrivalTime,
            burstTime: burstTime,
            remainingTime: burstTime,
            waitingTime: 0,
            turnaroundTime: 0,
            completionTime: 0,
            status: 'ready',
            totalExecuted: 0
        });
    }
    
    // Sort by arrival time for consistent ordering
    processes.sort((a, b) => a.arrivalTime - b.arrivalTime);
    
    return processes;
}

/**
 * Generate and display processes
 */
function generateAndDisplayProcesses() {
    state.processes = generateProcesses();
    resetGameState();
    renderProcessesTable();
    clearExecutionArea();
    updateUI();
    
    // Enable start button
    elements.startBtn.disabled = false;
    elements.restartBtn.disabled = true;
}

/**
 * Reset game state
 */
function resetGameState() {
    state.isRunning = false;
    state.isPaused = false;
    state.currentTime = 0;
    state.score = 0;
    state.totalDecisions = 0;
    state.correctDecisions = 0;
    state.results = [];
    state.ganttChart = [];
    state.rrQueue = [];
    state.metrics = {
        avgWaitingTime: 0,
        avgTurnaroundTime: 0,
        rank: ''
    };
    
    // Clear timer
    if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
    }
    
    updateScoreDisplay();
    updateTimeDisplay();
    updateAccuracyDisplay();
    updateTimerDisplay();
}

/**
 * Start the interactive game
 */
function startGame() {
    if (state.isRunning) return;
    
    state.isRunning = true;
    state.isPaused = false;
    elements.startBtn.disabled = true;
    elements.generateBtn.disabled = true;
    elements.algorithmSelect.disabled = true;
    elements.gameModeSelect.disabled = true;
    
    // Clear previous results
    clearExecutionArea();
    
    // Set all processes to waiting status immediately
    state.processes.forEach(process => {
        process.status = 'waiting';
    });
    
    // Initialize Round Robin queue if needed
    if (state.algorithm === 'rr') {
        state.rrQueue = [...state.processes];
    }
    
    // Start the game loop
    startGameLoop();
}

/**
 * Restart the game
 */
function restartGame() {
    state.isRunning = false;
    state.isPaused = false;
    
    if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
    }
    
    resetGameState();
    clearExecutionArea();
    updateScoreDisplay();
    updateTimeDisplay();
    updateAccuracyDisplay();
    updateTimerDisplay();
    
    elements.startBtn.disabled = false;
    elements.generateBtn.disabled = false;
    elements.algorithmSelect.disabled = false;
    elements.gameModeSelect.disabled = false;
    elements.restartBtn.disabled = true;
}

/**
 * Start the main game loop
 */
function startGameLoop() {
    // Update ready queue (show all non-completed processes)
    updateReadyQueue();
    
    // Check if game is over
    if (isGameComplete()) {
        endGame();
        return;
    }
    
    // If no processes in ready queue, game should be complete
    const readyProcesses = getReadyProcesses();
    if (readyProcesses.length === 0) {
        endGame();
        return;
    }
    
    // Start decision timer
    startDecisionTimer();
}

/**
 * Get processes that are ready to run (not completed)
 */
function getReadyProcesses() {
    return state.processes.filter(p => p.status !== 'completed');
}

/**
 * Update the ready queue display
 */
function updateReadyQueue() {
    elements.readyQueue.innerHTML = '';
    
    const readyProcesses = getReadyProcesses();
    
    if (readyProcesses.length === 0) {
        elements.readyQueue.innerHTML = '<span class="empty-text">No processes ready</span>';
        return;
    }
    
    readyProcesses.forEach(process => {
        const block = createProcessBlock(process);
        block.addEventListener('click', () => handleProcessClick(process.id));
        elements.readyQueue.appendChild(block);
    });
}

/**
 * Handle process selection by player
 */
function handleProcessClick(processId) {
    if (!state.isRunning || state.isPaused) return;
    
    const readyProcesses = getReadyProcesses();
    if (readyProcesses.length === 0) return;
    
    // Stop the timer
    stopDecisionTimer();
    
    state.totalDecisions++;
    
    // Get correct process for current algorithm
    const correctProcess = getCorrectProcess();
    const selectedProcess = state.processes.find(p => p.id === processId);
    
    if (selectedProcess.id === correctProcess.id) {
        // Correct choice
        state.score += 10;
        state.correctDecisions++;
        selectedProcess.status = 'running';
        playSound(200, 'square', 0.2);
        
        // Add visual feedback
        const block = document.querySelector(`.process-block[data-process="${processId}"]`);
        if (block) {
            block.classList.add('correct-choice');
            setTimeout(() => block.classList.remove('correct-choice'), 500);
        }
        
        // Execute the selected process
        executeProcess(selectedProcess);
    } else {
        // Wrong choice
        state.score -= 5;
        playSound(100, 'sawtooth', 0.2);
        
        // Add visual feedback
        const block = document.querySelector(`.process-block[data-process="${processId}"]`);
        if (block) {
            block.classList.add('wrong-choice');
            setTimeout(() => block.classList.remove('wrong-choice'), 500);
        }
        
        // Do NOT auto-select correct process - let player try again
        // Just restart the game loop to show the timer again
        setTimeout(() => {
            startGameLoop();
        }, 1000);
    }
}

/**
 * Get the correct process according to the selected algorithm
 */
function getCorrectProcess() {
    const readyProcesses = getReadyProcesses();
    
    switch (state.algorithm) {
        case 'fcfs':
            // First-Come, First-Served: follow original generated order
            return readyProcesses[0];
            
        case 'sjf':
            // Shortest Job First: shortest remaining time
            return readyProcesses.sort((a, b) => a.remainingTime - b.remainingTime)[0];
            
        case 'rr':
            // Round Robin: first in queue (FIFO)
            return state.rrQueue[0];
            
        default:
            return readyProcesses[0];
    }
}

/**
 * Execute a process
 */
function executeProcess(process) {
    const quantum = 2;
    let executionTime;
    
    if (state.algorithm === 'rr') {
        // Round Robin: execute for quantum or remaining time
        executionTime = Math.min(quantum, process.remainingTime);
    } else {
        // FCFS and SJF: execute completely
        executionTime = process.remainingTime;
    }
    
    // Update process
    process.remainingTime -= executionTime;
    process.totalExecuted += executionTime;
    
    // Add to Gantt chart
    state.ganttChart.push({
        process: process.id,
        startTime: state.currentTime,
        endTime: state.currentTime + executionTime,
        duration: executionTime
    });
    
    // Update running process display
    updateRunningProcess(process);
    
    // Render Gantt chart
    renderGanttChart();
    
    // Update time
    state.currentTime += executionTime;
    updateTimeDisplay();
    
    // Handle completion and Round Robin queue management
    if (process.remainingTime === 0) {
        // Process completed
        process.status = 'completed';
        process.completionTime = state.currentTime;
        process.turnaroundTime = process.completionTime - process.arrivalTime;
        process.waitingTime = process.turnaroundTime - process.burstTime;
        
        // Remove from RR queue if present
        if (state.algorithm === 'rr') {
            state.rrQueue = state.rrQueue.filter(p => p.id !== process.id);
        }
    } else {
        // Process not completed (Round Robin case)
        process.status = 'waiting';
        
        if (state.algorithm === 'rr') {
            // Move to end of queue
            state.rrQueue.shift(); // Remove from front
            state.rrQueue.push(process); // Add to end
        }
    }
    
    // Continue game loop
    setTimeout(startGameLoop, 1000); // 1 second delay between executions
}

/**
 * Start the decision timer
 */
function startDecisionTimer() {
    state.timerRemaining = state.timerDuration;
    updateTimerDisplay();
    
    state.timer = setInterval(() => {
        state.timerRemaining--;
        updateTimerDisplay();
        
        if (state.timerRemaining <= 0) {
            handleTimerExpired();
        }
    }, 1000);
}

/**
 * Stop the decision timer
 */
function stopDecisionTimer() {
    if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
    }
}

/**
 * Handle timer expiration
 */
function handleTimerExpired() {
    stopDecisionTimer();
    
    if (!state.isRunning) return;
    
    state.totalDecisions++;
    state.score -= 5; // Time penalty
    
    const correctProcess = getCorrectProcess();
    correctProcess.status = 'running';
    
    playSound(150, 'triangle', 0.3);
    
    // Visual feedback for timeout
    const blocks = document.querySelectorAll('.process-block');
    blocks.forEach(block => {
        block.classList.add('wrong-choice');
    });
    setTimeout(() => {
        blocks.forEach(block => block.classList.remove('wrong-choice'));
    }, 500);
    
    executeProcess(correctProcess);
}

/**
 * Update timer display
 */
function updateTimerDisplay() {
    elements.timerText.textContent = state.timerRemaining;
    
    // Update progress circle
    const circumference = 2 * Math.PI * 25;
    const offset = circumference - (state.timerRemaining / state.timerDuration) * circumference;
    elements.timerProgress.style.strokeDashoffset = offset;
    
    // Change color based on time remaining
    elements.timerProgress.parentElement.classList.remove('timer-warning', 'timer-danger');
    if (state.timerRemaining <= 2) {
        elements.timerProgress.parentElement.classList.add('timer-danger');
    } else if (state.timerRemaining <= 3) {
        elements.timerProgress.parentElement.classList.add('timer-warning');
    }
}

/**
 * Update score display
 */
function updateScoreDisplay() {
    elements.scoreDisplay.textContent = state.score;
}

/**
 * Update time display
 */
function updateTimeDisplay() {
    elements.timeDisplay.textContent = state.currentTime;
}

/**
 * Update accuracy display
 */
function updateAccuracyDisplay() {
    if (state.totalDecisions === 0) {
        elements.accuracyDisplay.textContent = '0%';
        return;
    }
    
    const accuracy = Math.round((state.correctDecisions / state.totalDecisions) * 100);
    elements.accuracyDisplay.textContent = `${accuracy}%`;
}

/**
 * Check if game is complete
 */
function isGameComplete() {
    return state.processes.every(p => p.status === 'completed');
}

/**
 * End the game and show results
 */
function endGame() {
    state.isRunning = false;
    stopDecisionTimer();
    
    calculateFinalMetrics();
    renderResultsTable();
    updateMetricsDisplay();
    
    elements.restartBtn.disabled = false;
    
    // Show rank
    const accuracy = state.totalDecisions > 0 ? (state.correctDecisions / state.totalDecisions) * 100 : 0;
    let rank = '';
    
    if (accuracy >= 90) {
        rank = 'CPU Master';
    } else if (accuracy >= 70) {
        rank = 'Scheduler Pro';
    } else {
        rank = 'Needs Optimisation';
    }
    
    state.metrics.rank = rank;
    
    // Flash final score
    elements.scoreDisplay.style.animation = 'pulse 1s infinite';
    setTimeout(() => {
        elements.scoreDisplay.style.animation = '';
    }, 3000);
    
    playSound(500, 'sine', 0.3);
}

/**
 * Calculate final metrics
 */
function calculateFinalMetrics() {
    const n = state.processes.length;
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;
    
    state.processes.forEach(process => {
        totalWaitingTime += process.waitingTime;
        totalTurnaroundTime += process.turnaroundTime;
    });
    
    state.metrics.avgWaitingTime = totalWaitingTime / n;
    state.metrics.avgTurnaroundTime = totalTurnaroundTime / n;
}

/**
 * Update metrics display
 */
function updateMetricsDisplay() {
    elements.avgWaitingTime.textContent = state.metrics.avgWaitingTime.toFixed(2);
    elements.avgTurnaroundTime.textContent = state.metrics.avgTurnaroundTime.toFixed(2);
    elements.score.textContent = `${state.score}`;
}

/**
 * Update running process display
 */
function updateRunningProcess(process) {
    elements.runningProcess.innerHTML = '';
    
    if (process) {
        const block = createProcessBlock(process);
        elements.runningProcess.appendChild(block);
    } else {
        elements.runningProcess.innerHTML = '<span class="empty-text">No process running</span>';
    }
}

/**
 * Create a process block element with full information
 */
function createProcessBlock(process) {
    const block = document.createElement('div');
    block.className = `process-block ${process.status === 'running' ? 'running' : ''}`;
    block.dataset.process = process.id;
    
    // Display full process information
    block.innerHTML = `
        <div><strong>${process.id}</strong></div>
        <div>AT: ${process.arrivalTime}</div>
        <div>BT: ${process.burstTime}</div>
        <div>RT: ${process.remainingTime}</div>
    `;
    
    return block;
}

/**
 * Render the Gantt chart
 */
function renderGanttChart() {
    // Only add new blocks, don't rebuild everything
    const timeline = elements.ganttChart.querySelector('.gantt-timeline') || document.createElement('div');
    if (!timeline.className) {
        timeline.className = 'gantt-timeline';
        timeline.innerHTML = `<span class="time-label">Time: 0</span>`;
        elements.ganttChart.appendChild(timeline);
    }
    
    // Add only the latest block
    const latestStep = state.ganttChart[state.ganttChart.length - 1];
    if (latestStep) {
        const block = document.createElement('div');
        block.className = `gantt-block ${latestStep.process === 'IDLE' ? 'idle' : ''}`;
        block.dataset.process = latestStep.process;
        
        if (latestStep.process === 'IDLE') {
            block.style.backgroundColor = '#555';
            block.textContent = 'IDLE';
        } else {
            block.textContent = `${latestStep.process}`;
        }
        
        // Set width based on duration
        const width = Math.max(60, latestStep.duration * 40);
        block.style.width = `${width}px`;
        
        elements.ganttChart.appendChild(block);
        
        // Update the final time label
        const timeLabels = timeline.querySelectorAll('.time-label');
        if (timeLabels.length > 0) {
            timeLabels[timeLabels.length - 1].textContent = `Time: ${latestStep.endTime}`;
        }
        
        // Add new time label for next step
        const newTimeLabel = document.createElement('span');
        newTimeLabel.className = 'time-label';
        newTimeLabel.textContent = `Time: ${latestStep.endTime}`;
        timeline.appendChild(newTimeLabel);
    }
}

/**
 * Render the processes table
 */
function renderProcessesTable() {
    elements.processesBody.innerHTML = '';
    
    state.processes.forEach(process => {
        const row = document.createElement('tr');
        
        const idCell = document.createElement('td');
        idCell.textContent = process.id;
        
        const arrivalCell = document.createElement('td');
        arrivalCell.textContent = process.arrivalTime;
        
        const burstCell = document.createElement('td');
        burstCell.textContent = process.burstTime;
        
        const statusCell = document.createElement('td');
        const statusBadge = document.createElement('span');
        statusBadge.className = getStatusClass(process.status);
        statusBadge.textContent = process.status.charAt(0).toUpperCase() + process.status.slice(1);
        statusCell.appendChild(statusBadge);
        
        row.appendChild(idCell);
        row.appendChild(arrivalCell);
        row.appendChild(burstCell);
        row.appendChild(statusCell);
        
        elements.processesBody.appendChild(row);
    });
}

/**
 * Get status class for styling
 */
function getStatusClass(status) {
    switch (status) {
        case 'ready': return 'status-badge status-ready';
        case 'waiting': return 'status-badge status-waiting';
        case 'running': return 'status-badge status-running';
        case 'completed': return 'status-badge status-completed';
        default: return 'status-badge status-ready';
    }
}

/**
 * Render the results table
 */
function renderResultsTable() {
    elements.resultsBody.innerHTML = '';
    
    state.processes.forEach(process => {
        const row = document.createElement('tr');
        
        const idCell = document.createElement('td');
        idCell.textContent = process.id;
        
        const arrivalCell = document.createElement('td');
        arrivalCell.textContent = process.arrivalTime;
        
        const burstCell = document.createElement('td');
        burstCell.textContent = process.burstTime;
        
        const waitingCell = document.createElement('td');
        waitingCell.textContent = process.waitingTime;
        
        const turnaroundCell = document.createElement('td');
        turnaroundCell.textContent = process.turnaroundTime;
        
        row.appendChild(idCell);
        row.appendChild(arrivalCell);
        row.appendChild(burstCell);
        row.appendChild(waitingCell);
        row.appendChild(turnaroundCell);
        
        elements.resultsBody.appendChild(row);
    });
}

/**
 * Clear execution area
 */
function clearExecutionArea() {
    elements.readyQueue.innerHTML = '<span class="empty-text">Queue is empty</span>';
    elements.runningProcess.innerHTML = '<span class="empty-text">No process running</span>';
    elements.ganttChart.innerHTML = '<div class="gantt-timeline"><span class="time-label">Time: 0</span></div>';
    elements.resultsBody.innerHTML = '';
    elements.avgWaitingTime.textContent = '-';
    elements.avgTurnaroundTime.textContent = '-';
    elements.score.textContent = '-';
}

/**
 * Update UI state
 */
function updateUI() {
    // Update button states
    elements.startBtn.disabled = state.processes.length === 0 || state.isRunning;
    elements.restartBtn.disabled = !state.isRunning && state.results.length === 0;
    
    // Update algorithm selection
    elements.algorithmSelect.value = state.algorithm;
    elements.gameModeSelect.value = state.gameMode;
    
    // Update game mode indicator
    const modeIndicator = document.querySelector('.mode-indicator');
    if (modeIndicator) {
        modeIndicator.remove();
    }
    
    const modeText = document.createElement('span');
    modeText.className = `game-mode-indicator mode-${state.gameMode}`;
    modeText.textContent = state.gameMode === 'practice' ? 'Practice Mode' : 'Challenge Mode';
    elements.header.appendChild(modeText);
}

/**
 * Play a sound effect
 */
function playSound(duration, type, volume) {
    if (!audioContext) return;
    
    try {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration / 1000);
    } catch (e) {
        // Audio failed, continue without sound
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', init);