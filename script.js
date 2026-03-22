// Grab our HTML elements
const video = document.getElementById('webcam');
const canvas = document.getElementById('snapshot');
const context = canvas.getContext('2d');
const statusBadge = document.getElementById('status-badge');
const cameraContainer = document.getElementById('camera-container');
const logList = document.getElementById('log-list');

// Configuration
const FLASK_URL = 'https://ai-proctor-backend-31o0.onrender.com';
const CAPTURE_INTERVAL_MS = 2000; // Take a picture every 2 seconds

// 1. Turn on the Webcam
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        statusBadge.textContent = "Camera Active. Analyzing...";
        statusBadge.className = "mt-4 px-4 py-3 rounded-lg bg-green-900/50 text-green-400 font-bold text-center text-lg border-l-4 border-green-500 transition-all";
        
        // Start the AI loop once the camera is ready
        setInterval(captureAndSend, CAPTURE_INTERVAL_MS);
    } catch (err) {
        console.error("Error accessing webcam: ", err);
        statusBadge.textContent = "Camera Access Denied";
        statusBadge.className = "mt-4 px-4 py-3 rounded-lg bg-red-900/50 text-red-400 font-bold text-center text-lg border-l-4 border-red-500 transition-all";
    }
}

// 2. Add an event to the log
function addLogEntry(message, isWarning = false) {
    const time = new Date().toLocaleTimeString();
    const li = document.createElement('li');
    li.innerHTML = `<span class="text-gray-500">[${time}]</span> <span class="${isWarning ? 'text-red-400' : 'text-gray-300'}">${message}</span>`;
    
    // Put new logs at the top
    logList.insertBefore(li, logList.firstChild);
}

// 3. The Core Loop: Snap photo -> Send to AI -> Update UI
async function captureAndSend() {
    // Make the hidden canvas the same size as the video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw the current video frame onto the canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert the canvas to a Base64 image string (jpeg format)
    const base64Image = canvas.toDataURL('image/jpeg', 0.8);

    try {
        // Send it to your Flask Backend
        const response = await fetch(FLASK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: base64Image })
        });

        const data = await response.json();
        
        // Update the UI based on what the AI Brain decided
        if (data.status === "Focused") {
            statusBadge.textContent = "Status: Focused";
            statusBadge.className = "mt-4 px-4 py-3 rounded-lg bg-green-900/50 text-green-400 font-bold text-center text-lg border-l-4 border-green-500 transition-all";
            cameraContainer.className = "col-span-2 bg-gray-800 p-4 rounded-xl shadow-lg border-2 border-green-500/50 transition-colors duration-300";
        } else {
            statusBadge.textContent = data.status; // e.g., "Violation: Off-Screen Gaze Detected"
            statusBadge.className = "mt-4 px-4 py-3 rounded-lg bg-red-900/50 text-red-400 font-bold text-center text-lg border-l-4 border-red-500 transition-all animate-pulse";
            cameraContainer.className = "col-span-2 bg-gray-800 p-4 rounded-xl shadow-lg border-2 border-red-500 transition-colors duration-300";
            
            // Log the cheating event
            addLogEntry(data.status, true);
        }

    } catch (error) {
        console.error("Backend connection failed:", error);
    }
}

// Boot up the system!
window.onload = startCamera;