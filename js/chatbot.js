// ================================
// StudyPilot
// Botpress Initialisation
// ================================

// Replace these with your Botpress values
const BOTPRESS_CONFIG = {
    clientId: "YOUR_CLIENT_ID",
    botId: "YOUR_BOT_ID"
};

// Wait until page loads
window.addEventListener("load", () => {

    if (!window.botpress) {
        console.log("Botpress script not loaded.");
        return;
    }

    window.botpress.init({

        botId: BOTPRESS_CONFIG.botId,

        clientId: BOTPRESS_CONFIG.clientId,

        configuration: {

            botName: "StudyPilot",

            botAvatar:
                "assets/logo.png",

            color: "#2563EB",

            themeMode: "light"

        }

    });

});