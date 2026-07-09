if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
}

document.addEventListener("DOMContentLoaded", () => {
  const fileInput = document.getElementById("lessonFile") || document.querySelector("input[type='file']");
  const dropZone = document.querySelector(".upload-area") || 
                    (fileInput ? fileInput.closest("div") : null);
  const processBtn = document.getElementById("summariseLesson");

  if (dropZone && fileInput) {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      }, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
      dropZone.addEventListener(eventName, () => {
        dropZone.style.backgroundColor = '#eef2ff';
        dropZone.style.borderColor = '#4f46e5';
      }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, () => {
        dropZone.style.backgroundColor = '';
        dropZone.style.borderColor = '';
      }, false);
    });

    dropZone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files && files.length > 0) {
        fileInput.files = files;
        const label = dropZone.querySelector("p");
        if (label) {
          label.innerText = `Selected File: ${files[0].name}`;
        }
      }
    }, false);
  }

  if (processBtn) {
    processBtn.addEventListener("click", processLesson);
  }
});

async function extractTextFromPDF(file) {
  if (typeof pdfjsLib === 'undefined') {
    throw new Error("PDF parser library is not loaded.");
  }
  
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = "";

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items.map(item => item.str).join(" ");
    fullText += pageText + "\n";
  }

  return fullText.trim();
}

async function processLesson(e) {
  if (e) e.preventDefault();

  const fileInput = document.getElementById("lessonFile") || document.querySelector("input[type='file']");
  const processBtn = document.getElementById("summariseLesson");
  const summaryContainer = document.getElementById("lessonSummary");
  const topicsList = document.getElementById("topicsList");
  const originalBtnText = processBtn ? processBtn.innerText : "Process Lesson";

  if (!fileInput || !fileInput.files.length) {
    alert("Please select or drop a PDF lesson file first!");
    return;
  }

  const file = fileInput.files[0];

  if (processBtn) {
    processBtn.innerText = "📄 Extracting PDF text...";
    processBtn.disabled = true;
  }

  if (summaryContainer) {
    summaryContainer.innerHTML = "<p><em>⏳ Extracting text from document...</em></p>";
  }

  try {
    let lessonText = "";

    if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
      lessonText = await extractTextFromPDF(file);
    } else {
      lessonText = await file.text();
    }

    if (!lessonText || lessonText.length < 5) {
      alert("Could not extract text from this PDF.");
      return;
    }

    if (processBtn) {
      processBtn.innerText = "⏳ Summarizing with Gemini AI...";
    }

    if (summaryContainer) {
      summaryContainer.innerHTML = "<p><em>🤖 Generating summary with StudyPilot AI...</em></p>";
    }

    const response = await fetch("https://n8ngc.codeblazar.org/webhook/studypilot-lesson-summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lesson_text: lessonText })
    });

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawSummary = data.summary || (typeof data === 'string' ? data : '');

    // 1. Render Summary Card
    if (rawSummary) {
      const formattedSummary = rawSummary
        .replace(/\n/g, "<br>")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

      if (summaryContainer) {
        summaryContainer.innerHTML = `<div style="line-height: 1.6; color: #334155;">${formattedSummary}</div>`;
      }
    }

    // 2. Render Key Topics Covered
    if (topicsList) {
      if (data.key_topics && Array.isArray(data.key_topics) && data.key_topics.length > 0) {
        topicsList.innerHTML = data.key_topics
          .map(topic => `<li style="margin-bottom: 8px;">${topic.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</li>`)
          .join('');
      } else if (rawSummary) {
        // Clean extraction based on full sentence blocks
        const paragraphs = rawSummary.split(/\n\s*\n/).filter(p => p.trim().length > 0);
        let extractedTopics = [];

        paragraphs.forEach(para => {
          // Clean quotes, formatting, and stray leading 's'
          const cleanPara = para
            .replace(/['"]/g, '')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/^s\s+/, '')
            .trim();

          if (cleanPara.length > 15) {
            // Take the first main sentence of each paragraph as a topic point
            const firstSentence = cleanPara.split('. ')[0];
            if (firstSentence && firstSentence.length > 10) {
              extractedTopics.push(firstSentence + (firstSentence.endsWith('.') ? '' : '.'));
            }
          }
        });

        if (extractedTopics.length > 0) {
          topicsList.innerHTML = extractedTopics.slice(0, 4)
            .map(t => `<li style="margin-bottom: 8px;">${t}</li>`)
            .join('');
        } else {
          topicsList.innerHTML = `<li>Core lesson concepts extracted successfully.</li>`;
        }
      }
    }

  } catch (error) {
    console.error("Error processing lesson:", error);
    alert(`Error: ${error.message}`);
    if (summaryContainer) {
      summaryContainer.innerHTML = `<p style="color: #ef4444;">Error: ${error.message}</p>`;
    }
  } finally {
    if (processBtn) {
      processBtn.innerText = originalBtnText;
      processBtn.disabled = false;
    }
  }
}