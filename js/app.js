// CSM HUB - Advanced Decryption Engine

document.addEventListener("DOMContentLoaded", () => {



    // MATRIX BACKGROUND
    const canvas = document.getElementById("matrix");
    const ctx = canvas.getContext("2d");

    let columns = [];
    const fontSize = 14;
    const characters = "01アイウエオカキクケコサシスセソ";

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        columns = Array(Math.floor(canvas.width / fontSize)).fill(1);
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    function drawMatrix() {
        ctx.fillStyle = "rgba(3, 7, 17, 0.09)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = fontSize + "px monospace";
        ctx.fillStyle = "#00f5a0";

        columns.forEach((y, index) => {
            const char = characters[
                Math.floor(Math.random() * characters.length)
            ];

            ctx.fillText(char, index * fontSize, y * fontSize);

            if (y * fontSize > canvas.height && Math.random() > 0.975) {
                columns[index] = 0;
            }

            columns[index]++;
        });
    }

    setInterval(drawMatrix, 55);

    // DECRYPTION ENGINE

    const symbols = "01#$%&*@ABCDEFGHIJKLMNOPQRSTUVWXYZアイウエオ";

    function decrypt(setText, finalText, duration = 1800) {
        let frame = 0;
        const totalFrames = 30;

        const interval = setInterval(() => {
            const progress = Math.min(frame / totalFrames, 1);
            const revealed = Math.floor(progress * finalText.length);

            let output = "";

            for (let i = 0; i < finalText.length; i++) {
                if (i < revealed) {
                    output += finalText[i];
                } else if (finalText[i] === " ") {
                    output += " ";
                } else {
                    output += symbols[
                        Math.floor(Math.random() * symbols.length)
                    ];
                }
            }

            setText(output);
            frame++;

            if (frame > totalFrames) {
                clearInterval(interval);
                setText(finalText);
            }
        }, duration / totalFrames);
    }

    // TITLE DECRYPTION

    const title = document.querySelector(".main-title");

    if (title) {
        const greenPart = title.querySelector("span");
        const textNode = Array.from(title.childNodes).find(
            node => node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0
        );

        const originalFirst = greenPart ? greenPart.textContent : "";
        const originalSecond = textNode ? textNode.textContent : "";

        if (greenPart) {
            decrypt(
                value => greenPart.textContent = value,
                originalFirst,
                2400
            );
        }

        if (textNode) {
            decrypt(
                value => textNode.nodeValue = value,
                originalSecond,
                2400
            );
        }
    }

    // TERMINAL DECRYPTION

    const terminal = document.getElementById("terminal-text");

    const messages = [
        "INITIALIZING CSM NETWORK...",
        "LOADING STUDENT DATABASE...",
        "ESTABLISHING SECURE CONNECTION...",
        "DECRYPTING SYSTEM...",
        "ALL SYSTEMS OPERATIONAL."
    ];

    let messageIndex = 0;

    function typeMessage() {
        if (!terminal || messageIndex >= messages.length) return;

        const currentMessage = messages[messageIndex];

        decrypt(
            value => terminal.textContent = value,
            currentMessage,
            1400
        );

        messageIndex++;

        setTimeout(typeMessage, 1900);
    }

    setTimeout(typeMessage, 900);

    // CINEMATIC ENTRY

    const enterButton = document.getElementById("enter-button");
    const launchScreen = document.getElementById("launch-screen");
    const homeScreen = document.getElementById("home-screen");

    if (enterButton && launchScreen && homeScreen) {
        enterButton.addEventListener("click", () => {
            launchScreen.classList.add("exit");

            setTimeout(() => {
                launchScreen.style.display = "none";
                homeScreen.classList.add("active");
            }, 1000);
        });
    }

    console.log(
        "%c CSM HUB ",
        "background:#00f5a0;color:#030711;font-size:22px;font-weight:bold;padding:10px;"
    );

    console.log("SYSTEM ONLINE // DECRYPTION ENGINE ACTIVE");
});
