// CSM HUB - Core System

document.addEventListener("DOMContentLoaded", () => {

    const status = document.querySelector(".status");

    const messages = [
        "INITIALIZING SYSTEM...",
        "LOADING CSM NETWORK...",
        "ESTABLISHING CONNECTION...",
        "SYSTEM READY."
    ];

    let index = 0;

    function updateStatus() {
        if (index < messages.length) {
            status.textContent = messages[index];
            index++;

            setTimeout(updateStatus, 1200);
        }
    }

    updateStatus();

    console.log("%c CSM HUB ", 
        "background:#00f5a0;color:#050810;font-size:20px;font-weight:bold;padding:10px;"
    );

    console.log("Welcome to the CSM Network.");
});
