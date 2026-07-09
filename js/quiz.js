// ================================
// StudyPilot - Quiz Result Logger
// Sends quiz results to n8n, which
// appends them to Google Sheets.
// ================================

// TODO: replace this with your n8n PRODUCTION webhook URL
// (not the webhook-test one - that only works while
// n8n's "Listen for test event" is active on the canvas)
const QUIZ_WEBHOOK_URL = "https://n8ngc.codeblazar.org/webhook/studypilot-quiz-results";

const logButton = document.getElementById("logResultBtn");
const statusOutput = document.getElementById("statusOutput");

logButton.addEventListener("click", async () => {

    const studentName = document.getElementById("studentName").value.trim();
    const lesson = document.getElementById("lessonName").value.trim();
    const score = document.getElementById("quizScore").value.trim();

    // Basic validation - don't send empty data
    if (!studentName || !lesson || !score) {
        statusOutput.innerHTML = `<p style="color:#dc2626;">Please fill in your name, lesson, and score before saving.</p>`;
        return;
    }

    // Give instant feedback while the request is in flight
    statusOutput.innerHTML = `<p>Saving your result...</p>`;
    logButton.disabled = true;

    try {
        const response = await fetch(QUIZ_WEBHOOK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                studentName: studentName,
                lesson: lesson,
                score: Number(score)
            })
        });

        if (!response.ok) {
            throw new Error(`Server responded with status ${response.status}`);
        }

        const data = await response.json();

        if (data.status === "saved") {
            statusOutput.innerHTML = `
                <p style="color:#16a34a;">
                    ✅ Saved! ${studentName}'s score of ${score} for "${lesson}" has been logged.
                </p>
            `;
            // Clear the form for the next entry
            document.getElementById("studentName").value = "";
            document.getElementById("lessonName").value = "";
            document.getElementById("quizScore").value = "";
        } else {
            statusOutput.innerHTML = `<p style="color:#dc2626;">Something unexpected happened. Please try again.</p>`;
        }

    } catch (error) {
        console.error("Quiz log error:", error);
        statusOutput.innerHTML = `
            <p style="color:#dc2626;">
                Couldn't save your result right now. Please check your connection and try again.
            </p>
        `;
    } finally {
        logButton.disabled = false;
    }
});
