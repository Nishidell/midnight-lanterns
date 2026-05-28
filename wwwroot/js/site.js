"use strict";

const connection = new signalR.HubConnectionBuilder()
    .withUrl("/lanternHub")
    .build();

// Grab our new HTML elements
const nightSky = document.getElementById("night-sky");
const wishModal = document.getElementById("wish-modal");
const thoughtInput = document.getElementById("thought-input");
const releaseBtn = document.getElementById("release-btn");
const closeBtn = document.getElementById("close-btn");
const cancelBtn = document.getElementById("cancel-btn");
const charCount = document.getElementById("char-count");

const closeReadBtn = document.getElementById("close-read-btn");
let activeStrangerLantern = null; // This will remember WHICH lantern we are reading

// Start the connection
releaseBtn.disabled = true;
connection.start().then(function () {
    releaseBtn.disabled = false;
    console.log("Connected to the Midnight Lanterns Hub!");
}).catch(function (err) {
    return console.error(err.toString());
});

// --- Modal Logic ---

// --- Modal Logic ---

const anchorLantern = document.getElementById("anchor-lantern");
const readModal = document.getElementById("read-modal");
const readText = document.getElementById("read-text");

// 1. Open the Write modal ONLY when the central anchor lantern is clicked
anchorLantern.addEventListener("click", function () {
    wishModal.classList.remove("hidden");
    thoughtInput.focus();
});

// Close Write Modal
function closeModal() {
    wishModal.classList.add("hidden");
    thoughtInput.value = "";
    updateCharCount();
}

// Attach close function to all close buttons
document.querySelectorAll(".close-modal").forEach(btn => {
    btn.addEventListener("click", closeModal);
});

// Close the modal function
function closeModal() {
    wishModal.classList.add("hidden");
    thoughtInput.value = "";
    updateCharCount();
}

closeBtn.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);

// Update character count as the user types
function updateCharCount() {
    const currentLength = thoughtInput.value.length;
    charCount.innerText = `${currentLength} / 200`;
}
thoughtInput.addEventListener("input", updateCharCount);

// Allow pressing "Ctrl + Enter" to release (since standard Enter creates a new line in a textarea)
thoughtInput.addEventListener("keydown", function (e) {
    if (e.ctrlKey && e.key === 'Enter') {
        releaseBtn.click();
    }
    // Close modal on Escape key
    if (e.key === 'Escape') {
        closeModal();
    }
});

// Send the wish to the server
releaseBtn.addEventListener("click", function (event) {
    const message = thoughtInput.value.trim();
    
    if (message) {
        connection.invoke("ReleaseLantern", message).catch(function (err) {
            return console.error(err.toString());
        });
        closeModal(); 
    }
    event.preventDefault();
});

// 4. Listen for incoming lanterns broadcasted from the server
connection.on("ReceiveLantern", function (message) {
    createLantern(message);
});

// 5. The function that dynamically creates and animates the lantern
function createLantern(message) {
    // Create the lantern div
    const lantern = document.createElement("div");
    lantern.classList.add("lantern");

    // Randomize where it appears horizontally (between 10% and 90% of screen width)
    const randomLeft = Math.floor(Math.random() * 80) + 10;
    lantern.style.left = randomLeft + "%";

// NEW: Randomize the flight path direction
    const flightPaths = ["driftUp", "driftLeft", "driftRight"];
    const randomPath = flightPaths[Math.floor(Math.random() * flightPaths.length)];

    // Randomize the speed
    const animationDuration = Math.floor(Math.random() * 20) + 25;
    lantern.style.animation = `${randomPath} ${animationDuration}s linear infinite`;

    document.body.appendChild(lantern);

    // 6. The "Stranger Glimpse" Feature - RESUME FLIGHT UPDATE
    lantern.addEventListener("click", function () {
        // Only trigger if it is actively flying
        if (lantern.style.animationPlayState !== "paused") {
            
            // Pause the floating animation
            lantern.style.animationPlayState = "paused";
            lantern.style.cursor = "default";
            
            // Inject the text and show the Read Modal
            readText.innerText = message;
            readModal.classList.remove("hidden");

            // Remember this specific lantern
            activeStrangerLantern = lantern;
        }
    });
}

enforceSkyLimit();

// --- Star Generation Logic ---

function generateStars() {
    const numberOfStars = 150; // You can adjust this to make the sky more or less dense!

    for (let i = 0; i < numberOfStars; i++) {
        // 1. Create the star element
        const star = document.createElement("div");
        star.classList.add("star");

        // 2. Randomize its position on the screen (0% to 100%)
        const randomX = Math.random() * 100;
        const randomY = Math.random() * 100;
        
        // 3. Randomize the size (between 1px and 3px)
        const size = Math.random() * 2 + 1;
        
        // 4. Randomize how fast it twinkles (between 2s and 5s) so they don't all blink at once
        const duration = Math.random() * 3 + 2;
        
        // 5. Apply all these random values to the CSS styles of the star
        star.style.left = randomX + "vw"; // vw = viewport width
        star.style.top = randomY + "vh";  // vh = viewport height
        star.style.width = size + "px";
        star.style.height = size + "px";
        star.style.animationDuration = duration + "s";

        // 6. Add it to the night sky!
        nightSky.appendChild(star);
    }
}

// --- Close Read Modal Logic ---
closeReadBtn.addEventListener("click", function () {
    // Hide the modal
    readModal.classList.add("hidden");

    // Unpause the lantern so it continues flying instead of vanishing!
    if (activeStrangerLantern) {
        activeStrangerLantern.style.animationPlayState = "running";
        activeStrangerLantern.style.cursor = "pointer";
        
        // Reset our tracker
        activeStrangerLantern = null; 
    }
});

// --- Sky Limit Logic ---
function enforceSkyLimit() {
    const MAX_LANTERNS = 15;
    
    // NEW: We only count lanterns that do NOT have the 'fading' class
    const activeLanterns = document.querySelectorAll('.lantern:not(.fading)');
    
    if (activeLanterns.length > MAX_LANTERNS) {
        // Grab the oldest active lantern
        const oldestLantern = activeLanterns[0];
        
        // NEW: Immediately mark it as 'fading' so the next split-second check ignores it
        oldestLantern.classList.add('fading');
        
        // Gracefully fade it out
        oldestLantern.style.transition = "opacity 1s ease";
        oldestLantern.style.opacity = "0";
        
        // Wait 1 second for the fade to finish, then delete it from the DOM
        setTimeout(() => {
            if (document.body.contains(oldestLantern)) {
                oldestLantern.remove();
            }
        }, 1000);
    }
}

// Call the function immediately so the stars appear when the page loads
generateStars();

