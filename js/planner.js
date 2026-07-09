const checkboxes = document.querySelectorAll(".task-list input");

checkboxes.forEach(box => {

    box.addEventListener("change", () => {

        const completed = document.querySelectorAll(".task-list input:checked").length;

        console.log(`${completed} task(s) completed`);

    });

});


// ================================
// Save Revision Session to Calendar
// ================================

// TODO: replace with your n8n PRODUCTION webhook URL for the Calendar workflow
const CALENDAR_WEBHOOK_URL = "https://n8ngc.codeblazar.org/webhook/studypilot-add-revision";

const calendarButton = document.getElementById("saveToCalendarBtn");
const calendarStatusOutput = document.getElementById("calendarStatusOutput");

calendarButton.addEventListener("click", async () => {

    const lesson = document.getElementById("calLesson").value.trim();
    const date = document.getElementById("calDate").value;
    const time = document.getElementById("calTime").value;

    if (!lesson || !date || !time) {
        calendarStatusOutput.innerHTML = `<p style="color:#dc2626;">Please fill in the lesson, date, and time before saving.</p>`;
        return;
    }

    calendarStatusOutput.innerHTML = `<p>Adding to your calendar...</p>`;
    calendarButton.disabled = true;

    try {
        const response = await fetch(CALENDAR_WEBHOOK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                lesson: lesson,
                date: date,
                time: time
            })
        });

        if (!response.ok) {
            throw new Error(`Server responded with status ${response.status}`);
        }

        const data = await response.json();

        if (data.status === "event created") {
            calendarStatusOutput.innerHTML = `
                <p style="color:#16a34a;">
                    ✅ Revision session for "${lesson}" added to your calendar on ${date} at ${time}.
                </p>
            `;
            document.getElementById("calLesson").value = "";
            document.getElementById("calDate").value = "";
            document.getElementById("calTime").value = "";
        } else {
            calendarStatusOutput.innerHTML = `<p style="color:#dc2626;">Something unexpected happened. Please try again.</p>`;
        }

    } catch (error) {
        console.error("Calendar save error:", error);
        calendarStatusOutput.innerHTML = `
            <p style="color:#dc2626;">
                Couldn't add this to your calendar right now. Please check your connection and try again.
            </p>
        `;
    } finally {
        calendarButton.disabled = false;
    }
});