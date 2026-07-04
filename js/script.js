// ==========================================
// 1. GLOBAL FUNCTIONS (For HTML inline clicks)
// ==========================================

// Tab System Logic (For 500ml vs 350ml sizes)
function openTab(evt, tabId) {
    // Hide all tab contents
    const tabContents = document.getElementsByClassName("tab-content");
    for (let i = 0; i < tabContents.length; i++) {
        tabContents[i].classList.remove("active");
    }

    // Remove 'active' class from all buttons
    const tabBtns = document.getElementsByClassName("tab-btn");
    for (let i = 0; i < tabBtns.length; i++) {
        tabBtns[i].classList.remove("active");
    }

    // Show the current tab, and add an "active" class to the button
    document.getElementById(tabId).classList.add("active");
    evt.currentTarget.classList.add("active");
}


// ==========================================
// 2. MAIN EVENT LISTENER (Runs when page loads)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {

    // --- Navbar Scroll Effect ---
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // --- Two-Way Scroll Animations ---
    const observerOptions = { root: null, threshold: 0.15, rootMargin: "0px" };
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('show');
            } else {
                entry.target.classList.remove('show');
            }
        });
    }, observerOptions);

    const hiddenElements = document.querySelectorAll('.hidden');
    hiddenElements.forEach((el) => observer.observe(el));

    // --- Image Zoom (Lightbox) ---
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('zoomed-img');
    const closeLightbox = document.querySelector('.close-lightbox');
    const zoomableImages = document.querySelectorAll('.zoomable');

    if (lightbox && lightboxImg) {
        zoomableImages.forEach(img => {
            img.addEventListener('click', function() {
                lightbox.style.display = "block";
                lightboxImg.src = this.src;
            });
        });

        closeLightbox.addEventListener('click', () => { lightbox.style.display = "none"; });
        lightbox.addEventListener('click', (e) => {
            if (e.target !== lightboxImg) { lightbox.style.display = "none"; }
        });
    }

    // --- Stealthy Amazon Redirect ---
    const buyBtns = document.querySelectorAll('.buy-btn');
    const modal = document.getElementById('amazon-modal');

    if (modal) {
        buyBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                // Get the specific Amazon link for this size from the data-link attribute
                const amazonLink = btn.getAttribute('data-link');

                modal.classList.add('show-modal');
                // Redirect securely after 1.5 seconds
                setTimeout(() => { window.location.href = amazonLink; }, 1500);
            });
        });
    }

    // --- Draggable AI Ball ---
    const aiBall = document.getElementById('ai-ball');
    const chatWindow = document.getElementById('ai-chat-window');
    const closeChatBtn = document.getElementById('close-chat');

    let isDragging = false, hasMoved = false;
    let offsetX, offsetY;

    if (aiBall && chatWindow) {
        aiBall.addEventListener('mousedown', (e) => {
            isDragging = true;
            hasMoved = false;
            offsetX = e.clientX - aiBall.getBoundingClientRect().left;
            offsetY = e.clientY - aiBall.getBoundingClientRect().top;
            aiBall.style.cursor = 'grabbing';
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            hasMoved = true; // Differentiates a drag from a simple click

            let newX = e.clientX - offsetX;
            let newY = e.clientY - offsetY;

            // Keep the ball inside the screen boundaries
            newX = Math.max(0, Math.min(newX, window.innerWidth - aiBall.offsetWidth));
            newY = Math.max(0, Math.min(newY, window.innerHeight - aiBall.offsetHeight));

            aiBall.style.left = `${newX}px`;
            aiBall.style.top = `${newY}px`;
            aiBall.style.right = 'auto';
            aiBall.style.bottom = 'auto';
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                aiBall.style.cursor = 'grab';
            }
        });

        // Open chat window if clicked (and not dragged)
        aiBall.addEventListener('click', () => {
            if (!hasMoved) { chatWindow.classList.toggle('hide-chat'); }
        });

        closeChatBtn.addEventListener('click', () => { chatWindow.classList.add('hide-chat'); });
    }

    // --- Direct Gemini API Chat System (no backend server needed) ---
    const chatInput = document.getElementById('ai-input');
    const chatSend = document.getElementById('ai-send');
    const chatBody = document.getElementById('ai-body');

    function appendMessage(text, isUser) {
        const msgDiv = document.createElement('div');
        msgDiv.className = isUser ? 'user-message' : 'ai-message';
        msgDiv.innerText = text;
        chatBody.appendChild(msgDiv);
        chatBody.scrollTop = chatBody.scrollHeight;
    }

    // Matches server.js: app.listen(3000) + app.post('/api/chat')
    const API_URL = '/api/chat';

    async function fetchGeminiResponse(userText) {
        const loadingId = 'loading-' + Date.now();
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'ai-message';
        loadingDiv.id = loadingId;
        loadingDiv.innerText = "Thinking...";
        chatBody.appendChild(loadingDiv);
        chatBody.scrollTop = chatBody.scrollHeight;

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userText })
            });

            // Try to parse JSON even on error responses (server sends error JSON on 400/500)
            let data;
            try {
                data = await response.json();
            } catch {
                data = null;
            }

            document.getElementById(loadingId)?.remove();

            if (!response.ok) {
                // server.js returns { "error": "..." } for 400/500 cases
                const errMsg = data?.error || `Server error (status ${response.status}).`;
                appendMessage(errMsg, false);
                return;
            }

            if (data && data.reply) {
                appendMessage(data.reply, false);
            } else {
                appendMessage("Sorry, I am having trouble connecting to the server right now.", false);
            }

        } catch (error) {
            document.getElementById(loadingId)?.remove();
            appendMessage("Server connection error. Make sure your Node.js backend is running on port 3000.", false);
            console.error("fetchGeminiResponse error:", error);
        }
    }

    if (chatSend && chatInput) {
        chatSend.addEventListener('click', () => {
            const text = chatInput.value.trim();
            if (text === '') return;

            appendMessage(text, true);
            chatInput.value = '';

            // Call Gemini directly - no backend server involved
            fetchGeminiResponse(text);
        });

        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') chatSend.click();
        });
    }
});
