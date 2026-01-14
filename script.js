document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('fire-canvas');
    const ctx = canvas.getContext('2d');
    const matchstick = document.getElementById('matchstick');
    const woodTarget = document.getElementById('wood-target');
    const instructionText = document.getElementById('instruction-text');
    const flameTip = matchstick.querySelector('.flame-tip');

    let isFireLit = false;
    let particles = [];

    // Canvas Resize
    canvas.width = 600;
    canvas.height = 700;

    // --- Intro Logic ---
    const introOverlay = document.getElementById('intro-overlay');
    const proceedBtn = document.getElementById('proceed-btn');
    const appContainer = document.querySelector('.app-container');
    const optionChips = document.querySelectorAll('.option-chip');
    const customInput = document.getElementById('custom-burden');

    let selectedBurdens = [];

    function updateProceedButton() {
        const hasCustom = customInput.value.trim().length > 0;
        if (selectedBurdens.length > 0 || hasCustom) {
            proceedBtn.classList.remove('disabled');
        } else {
            proceedBtn.classList.add('disabled');
        }
    }

    // Chip Selection
    optionChips.forEach(chip => {
        chip.addEventListener('click', () => {
            chip.classList.toggle('selected');
            const value = chip.dataset.value;

            if (chip.classList.contains('selected')) {
                selectedBurdens.push(value);
            } else {
                selectedBurdens = selectedBurdens.filter(b => b !== value);
            }
            updateProceedButton();
        });
    });

    // Custom Input Listener
    customInput.addEventListener('input', updateProceedButton);

    proceedBtn.addEventListener('click', handleIntroProceed);

    function handleIntroProceed() {
        let allBurdens = [...selectedBurdens];
        const customValue = customInput.value.trim();
        if (customValue) {
            allBurdens.push(customValue);
        }

        if (allBurdens.length > 0) {
            introOverlay.style.opacity = '0';
            setTimeout(() => {
                introOverlay.style.display = 'none';
                appContainer.classList.remove('hidden-initially');

                // Format text: "Negativity, Fear & Stress"
                const text = allBurdens.join(", ").replace(/, ([^,]*)$/, ' & $1');

                instructionText.innerHTML = `Drag the matchstick to burn your <span class="text-gradient" style="font-weight:700">${text}</span> 🔥`;
            }, 1000);
        }
    }

    // --- Draggable Logic ---
    let isDragging = false;
    let startX, startY, initialMatchX, initialMatchY;

    // Mouse Events
    matchstick.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);

    // Touch Events
    matchstick.addEventListener('touchstart', (e) => startDrag(e.touches[0]));
    document.addEventListener('touchmove', (e) => drag(e.touches[0]));
    document.addEventListener('touchend', endDrag);

    function startDrag(e) {
        if (isFireLit) return; // Already lit
        isDragging = true;

        const rect = matchstick.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;

        // Disable transition during drag for smoothness
        matchstick.style.transition = 'none';

        // Calculate offset to keep cursor relative to element
        matchstick.style.position = 'fixed'; // Float above everything
        matchstick.style.left = `${rect.left}px`;
        matchstick.style.top = `${rect.top}px`;
        matchstick.style.zIndex = '1000';
    }

    function drag(e) {
        if (!isDragging) return;
        // e is either MouseEvent or Touch object

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        // Update position (simple relative move)
        // Actually since we set to fixed, let's just follow cursor directly centered?
        // Let's stick to the delta relative to start
        matchstick.style.transform = `translate(${dx}px, ${dy}px)`;

        // Check collision for "Pre-light" (maybe show a spark?)
    }

    function endDrag(e) {
        if (!isDragging) return;
        isDragging = false;

        const matchRect = matchstick.getBoundingClientRect();
        const woodRect = woodTarget.getBoundingClientRect();

        // Check Collision
        if (
            matchRect.left < woodRect.right &&
            matchRect.right > woodRect.left &&
            matchRect.top < woodRect.bottom &&
            matchRect.bottom > woodRect.top
        ) {
            // Collision Detected!
            lightFire();
        } else {
            // Snap back
            resetMatchstick();
        }
    }

    function resetMatchstick() {
        matchstick.style.transition = 'all 0.5s ease';
        matchstick.style.transform = 'translate(0, 0)';
        matchstick.style.position = 'relative';
        matchstick.style.left = 'auto';
        matchstick.style.top = 'auto';
        matchstick.style.zIndex = 'auto';
    }

    function lightFire() {
        isFireLit = true;
        flameTip.classList.remove('hidden'); // Light the match too

        let message = "Happy Bhogi! 🔥";
        if (selectedBurdens.length > 0) {
            const text = selectedBurdens.join(", ").replace(/, ([^,]*)$/, ' & $1');
            message = `Happy Bhogi! You have burnt <br><span class="text-gradient" style="font-size: 1.5rem; display:block; margin-top:0.5rem;">${text}</span>`;
        }

        instructionText.innerHTML = message;
        instructionText.style.opacity = '1';
        instructionText.classList.add('text-gradient');

        // Start the bonfire loop
        animateFire();

        // Hide matchstick after a moment
        setTimeout(() => {
            matchstick.style.opacity = '0';
        }, 1000);
    }


    // --- Particle System (Bonfire) ---
    class Particle {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = canvas.width / 2 + (Math.random() - 0.5) * 120;
            this.y = canvas.height - 20;

            // Velocity scales with intensity
            const velocityScale = 0.3 + (0.7 * fireIntensity);
            this.vx = (Math.random() - 0.5) * 3;
            // Start slower, grow faster
            this.vy = (-Math.random() * 6 - 3) * velocityScale;

            this.size = (Math.random() * 10 + 5) * velocityScale; // Smaller at start
            this.hue = Math.random() * 45;
            this.life = 100 * velocityScale; // Lives shorter at start
            this.decay = Math.random() * 1 + 0.5;
        }

        update() {
            this.x += this.vx + (Math.sin(Date.now() / 200) * 0.8);
            this.y += this.vy;
            this.life -= this.decay;
            this.size *= 0.96;

            if (this.life <= 0 || this.size <= 0.5) {
                this.reset();
            }

            // Optional: If intensity dropped (reset), kill value? 
            // Nah, let them die naturally
        }

        draw() {
            // Bright fire for dark background
            ctx.fillStyle = `hsla(${this.hue}, 100%, 50%, ${this.life / 100})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    let fireIntensity = 0; // 0 to 1

    function animateFire() {
        if (!isFireLit) return;

        // Gradual growth
        if (fireIntensity < 1) {
            fireIntensity += 0.005; // Takes about 200 frames (3-4s) to reach full size
        }

        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.globalCompositeOperation = 'lighter';

        // Particle count scales with intensity
        const maxParticles = 200; // Final target
        const currentTarget = Math.floor(maxParticles * fireIntensity);

        if (particles.length < currentTarget) {
            particles.push(new Particle());
            particles.push(new Particle());
            // Boost spawn rate slightly if very low
            if (fireIntensity > 0.5) {
                particles.push(new Particle());
            }
        }

        particles.forEach(p => {
            p.update();
            p.draw();
        });

        requestAnimationFrame(animateFire);
    }
});
