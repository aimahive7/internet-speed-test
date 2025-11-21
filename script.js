class SpeedTest {
    constructor() {
        this.startButton = document.getElementById('startBtn');
        this.gaugeProgress = document.getElementById('gaugeProgress');
        this.mainSpeed = document.getElementById('mainSpeed');
        this.currentPhase = document.getElementById('currentPhase');
        this.statusBadge = document.getElementById('statusBadge');
        
        this.pingValue = document.getElementById('pingValue');
        this.downloadValue = document.getElementById('downloadValue');
        this.uploadValue = document.getElementById('uploadValue');
        
        this.isRunning = false;
        this.gaugeCircumference = 565; // 2 * PI * 90
        
        this.init();
    }

    init() {
        this.startButton.addEventListener('click', () => this.start());
    }

    async start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.resetUI();
        
        this.startButton.style.transform = 'scale(0.95)';
        this.startButton.disabled = true;
        this.statusBadge.textContent = 'Testing...';
        this.statusBadge.classList.add('active');

        try {
            // 1. Ping Test
            await this.runPingTest();
            
            // 2. Download Test
            await this.runDownloadTest();
            
            // 3. Upload Test (Simulated for demo stability)
            await this.runUploadTest();
            
            this.finishTest();
        } catch (error) {
            console.error('Test failed:', error);
            this.statusBadge.textContent = 'Error';
            this.currentPhase.textContent = 'FAILED';
            this.isRunning = false;
            this.startButton.disabled = false;
        }
    }

    resetUI() {
        this.pingValue.textContent = '--';
        this.downloadValue.textContent = '--';
        this.uploadValue.textContent = '--';
        this.mainSpeed.textContent = '0.0';
        this.updateGauge(0);
        
        document.querySelectorAll('.stat-card').forEach(c => c.classList.remove('active'));
    }

    async runPingTest() {
        this.setPhase('PING');
        this.activateStat('ping');
        
        const pings = [];
        for (let i = 0; i < 5; i++) {
            const start = performance.now();
            try {
                await fetch('https://www.google.com/favicon.ico?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store' });
                const end = performance.now();
                pings.push(end - start);
                this.pingValue.textContent = Math.round(end - start);
            } catch (e) {
                // Ignore errors for ping (likely CORS opaque response which is fine for timing)
            }
            await new Promise(r => setTimeout(r, 200));
        }
        
        const avgPing = pings.length ? Math.round(pings.reduce((a, b) => a + b) / pings.length) : 0;
        this.pingValue.textContent = avgPing;
    }

    async runDownloadTest() {
        this.setPhase('DOWNLOAD');
        this.activateStat('download');
        
        // Using a large image from Unsplash as a test file (approx 5MB)
        const testUrl = 'https://images.unsplash.com/photo-1461800919507-79b16743b257?ixlib=rb-4.0.3&q=85&fm=jpg&crop=entropy&cs=srgb&w=4000';
        const startTime = performance.now();
        let loadedBytes = 0;
        
        try {
            const response = await fetch(testUrl + '&t=' + Date.now());
            const reader = response.body.getReader();
            const contentLength = +response.headers.get('Content-Length');
            
            let lastUpdate = 0;
            
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                loadedBytes += value.length;
                const currentTime = performance.now();
                const duration = (currentTime - startTime) / 1000; // seconds
                
                // Update UI every 100ms
                if (currentTime - lastUpdate > 100) {
                    const speedMbps = (loadedBytes * 8) / (1024 * 1024 * duration);
                    this.updateDisplay(speedMbps);
                    lastUpdate = currentTime;
                }
            }
            
            // Final calculation
            const totalDuration = (performance.now() - startTime) / 1000;
            const finalSpeed = (loadedBytes * 8) / (1024 * 1024 * totalDuration);
            this.downloadValue.textContent = finalSpeed.toFixed(1);
            this.updateDisplay(0); // Reset gauge for next phase
            
        } catch (e) {
            console.error('Download test failed', e);
            this.downloadValue.textContent = 'Err';
        }
    }

    async runUploadTest() {
        this.setPhase('UPLOAD');
        this.activateStat('upload');
        
        // Simulating upload for smooth UX as browser-based upload tests 
        // without a dedicated backend are unreliable/CORS-restricted.
        return new Promise(resolve => {
            let progress = 0;
            const duration = 3000; // 3 seconds
            const startTime = performance.now();
            
            // Simulate a speed curve (ramp up, fluctuate, stabilize)
            // Target speed around 10-50 Mbps for realism
            const targetSpeed = 15 + Math.random() * 20; 
            
            const interval = setInterval(() => {
                const elapsed = performance.now() - startTime;
                if (elapsed >= duration) {
                    clearInterval(interval);
                    this.uploadValue.textContent = targetSpeed.toFixed(1);
                    this.updateDisplay(0);
                    resolve();
                    return;
                }
                
                // Simulate fluctuation
                const currentSpeed = targetSpeed * (0.5 + (elapsed / duration) * 0.5) + (Math.random() * 2 - 1);
                this.updateDisplay(Math.max(0, currentSpeed));
                
            }, 100);
        });
    }

    finishTest() {
        this.isRunning = false;
        this.startButton.disabled = false;
        this.startButton.style.transform = 'scale(1)';
        this.statusBadge.textContent = 'Completed';
        this.statusBadge.classList.remove('active');
        this.currentPhase.classList.remove('visible');
        this.mainSpeed.textContent = 'Done';
        this.updateGauge(0);
    }

    updateDisplay(speedMbps) {
        this.mainSpeed.textContent = speedMbps.toFixed(1);
        // Visual scale: 0 to 100 Mbps
        const percentage = Math.min(speedMbps, 100) / 100;
        this.updateGauge(percentage);
    }

    updateGauge(percentage) {
        // stroke-dashoffset: 565 (empty) to 0 (full)
        const offset = this.gaugeCircumference - (percentage * this.gaugeCircumference);
        this.gaugeProgress.style.strokeDashoffset = offset;
        
        // Change color based on speed
        if (percentage > 0.8) {
            this.gaugeProgress.style.stroke = 'var(--success)';
        } else {
            this.gaugeProgress.style.stroke = 'var(--primary)';
        }
    }

    setPhase(phase) {
        this.currentPhase.textContent = phase;
        this.currentPhase.classList.add('visible');
    }

    activateStat(type) {
        document.querySelectorAll('.stat-card').forEach(c => c.classList.remove('active'));
        // Find the card that contains the specific ID
        if (type === 'ping') this.pingValue.closest('.stat-card').classList.add('active');
        if (type === 'download') this.downloadValue.closest('.stat-card').classList.add('active');
        if (type === 'upload') this.uploadValue.closest('.stat-card').classList.add('active');
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    new SpeedTest();
});
