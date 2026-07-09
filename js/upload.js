// ================================
// StudyPilot - Assignment Analysis
// Sends the assignment brief to n8n, which
// calls Gemini AI and returns a structured
// breakdown of the brief.
//
// Two ways data can reach the webhook:
// 1. Pasted text or a .txt file -> sent as JSON
//    (n8n reads it straight from the request body).
// 2. A .pdf file -> sent as multipart/form-data
//    (n8n extracts the text server-side using its
//    "Extract from File" node, since PDFs can't be
//    read as plain text in the browser).
// ================================

// TODO: replace this with your n8n PRODUCTION webhook URL
// (not the webhook-test one - that only works while
// n8n's "Listen for test event" is active on the canvas)
const ASSIGNMENT_WEBHOOK_URL = "https://n8ngc.codeblazar.org/webhook/studypilot-assignment-analysis";

const fileInput = document.getElementById("assignmentFile");
const pasteInput = document.getElementById("assignmentPasteText");
const summaryOutput = document.getElementById("summaryOutput");
const button = document.getElementById("generateSummary");

// Reads a .txt file as plain text using the browser's FileReader API.
function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
    });
}

// Shared handling for whatever n8n sends back, regardless of which
// path (text or PDF) was used to get there.
async function handleResponse(response) {
    if (!response.ok) {
        throw new Error(`Server responded with status ${response.status}`);
    }

    // Read as text first so we can show the raw response if JSON parsing
    // fails - this makes debugging n8n workflow issues much easier than
    // a generic "Unexpected end of JSON input" error.
    const rawText = await response.text();

    if (!rawText || rawText.trim() === "") {
        console.error("Assignment analysis: server returned an EMPTY response body. This usually means the n8n workflow's 'Respond to Webhook' node isn't configured correctly, or the workflow isn't Published/Active.");
        summaryOutput.innerHTML = `
            <p style="color:#dc2626;">
                The AI server responded, but sent back nothing. This usually means the n8n workflow behind this feature isn't fully set up yet (check its "Respond to Webhook" node and make sure the workflow is Published).
            </p>
        `;
        return;
    }

    let data;
    try {
        data = JSON.parse(rawText);
    } catch (parseErr) {
        console.error("Assignment analysis: response wasn't valid JSON. Raw response was:", rawText);
        summaryOutput.innerHTML = `
            <p style="color:#dc2626;">
                The AI server sent back something unexpected (not valid JSON). Check the browser console for the raw response - this usually points to a formatting issue in the n8n workflow's response body.
            </p>
        `;
        return;
    }

    if (data.summary) {
        // Turn the AI's line breaks into <br> so it renders readably
        const formatted = data.summary.replace(/\n/g, "<br>");

        summaryOutput.innerHTML = `<div>${formatted}</div>`;

        document.getElementById("objectiveStatus").innerHTML = "✅ Found";
        document.getElementById("deliverableStatus").innerHTML = "✅ Found";
        document.getElementById("dateStatus").innerHTML = "✅ Found";
        document.getElementById("keywordStatus").innerHTML = "✅ Found";
    } else {
        summaryOutput.innerHTML = `<p style="color:#dc2626;">Something unexpected happened. Please try again.</p>`;
    }
}

function handleError(error) {
    console.error("Assignment analysis error:", error);
    summaryOutput.innerHTML = `
        <p style="color:#dc2626;">
            Couldn't analyze your assignment right now. Please check your connection and try again.
        </p>
    `;
}

// Path 1: pasted text or .txt file content -> JSON body
async function sendTextRequest(assignmentText) {
    summaryOutput.innerHTML = `<p>Analyzing your assignment brief with AI... this may take a few seconds.</p>`;
    button.disabled = true;

    try {
        const response = await fetch(ASSIGNMENT_WEBHOOK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                assignmentText: assignmentText
            })
        });

        await handleResponse(response);
    } catch (error) {
        handleError(error);
    } finally {
        button.disabled = false;
    }
}

// Path 2: raw PDF file -> multipart/form-data, extracted server-side by n8n
async function sendFileRequest(file) {
    summaryOutput.innerHTML = `<p>Analyzing your PDF with AI... this may take a little longer for larger files.</p>`;
    button.disabled = true;

    try {
        const formData = new FormData();
        // Field name here ("assignmentFile") must match the "Input Binary Field"
        // configured in n8n's "Extract from File" node.
        formData.append("assignmentFile", file);

        // Note: do NOT manually set a Content-Type header here - the browser
        // sets "multipart/form-data" with the correct boundary automatically
        // when the body is a FormData object. Setting it manually breaks it.
        const response = await fetch(ASSIGNMENT_WEBHOOK_URL, {
            method: "POST",
            body: formData
        });

        await handleResponse(response);
    } catch (error) {
        handleError(error);
    } finally {
        button.disabled = false;
    }
}

button.addEventListener("click", async () => {

    const pastedText = pasteInput ? pasteInput.value.trim() : "";
    const file = fileInput.files[0];

    // Pasted text always takes priority if present.
    if (pastedText) {
        await sendTextRequest(pastedText);
        return;
    }

    if (!file) {
        alert("Please upload a .txt or .pdf file, or paste your assignment brief.");
        return;
    }

    const lowerName = file.name.toLowerCase();

    if (lowerName.endsWith(".txt")) {
        try {
            const text = await readFileAsText(file);
            if (!text.trim()) {
                alert("That file appears to be empty.");
                return;
            }
            await sendTextRequest(text);
        } catch (err) {
            console.error("File read error:", err);
            alert("Couldn't read that file. Please try pasting the text instead.");
        }
        return;
    }

    if (lowerName.endsWith(".pdf")) {
        await sendFileRequest(file);
        return;
    }

    alert("Only .txt and .pdf files are supported right now. Please paste the text instead.");
});
