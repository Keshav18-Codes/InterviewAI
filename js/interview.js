// InterviewAI - interview setup, room and report
const INTERVIEW_API = (["localhost", "127.0.0.1"].includes(location.hostname)
    ? "http://127.0.0.1:8000" : "https://interviewai-02j5.onrender.com") + "/api/interview";
const QUESTION_COUNT = {
    5: 3,
    10: 5,
    15: 7,
    20: 10
};

const byId = id => document.getElementById(id);
const load = key => JSON.parse(sessionStorage.getItem(key) || "null");
const store = (key, value) => sessionStorage.setItem(
    key,
    JSON.stringify(value)
);

async function callApi(path, body) {
    const response = await fetch(`${INTERVIEW_API}/${path}`, {
        method: body
            ? "POST"
            : "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${sessionStorage.getItem("interviewaiToken")}`
        },
        body: body
            ? JSON.stringify(body)
            : undefined
    });
    if (response.status === 401) {
        sessionStorage.removeItem("interviewaiToken");
        sessionStorage.removeItem("interviewaiUser");
        window.location.href = "login.html";
        throw new Error("Please log in again.");
    }
    const data = await response.json();
    if (!response.ok) {
        throw new Error(
            typeof data.detail === "string"
                ? data.detail
                : `Request failed (${response.status})`
        );
    }
    return data;
}

function apiSettings(s) {
    return {job_role: s.role, interview_type: s.type, experience_level: s.experience, difficulty: s.difficulty};
}

// Adds a heading and text (or a list) safely, without innerHTML
function addBlock(parent, title, content) {
    const heading = document.createElement("h3");
    heading.textContent = title;
    parent.appendChild(heading);

    const element = document.createElement(
        Array.isArray(content)
            ? "ul"
            : "p"
    );
    if (Array.isArray(content)) {
        content.forEach(text => {
            const item = document.createElement("li");
            item.textContent = text;
            element.appendChild(item);
        });
    } else {
        element.textContent = content;
    }
    parent.appendChild(element);
}

// ===== 1. SETUP PAGE =====
const setupForm = byId("interviewSetupForm");

if (setupForm) {
    byId("jobRole").maxLength = 100;

    setupForm.addEventListener("submit", event => {
        event.preventDefault();

        const settings = {
            role: byId("jobRole")
                .value
                .trim(),
            type: byId("interviewType").value,
            experience: byId("experience").value,
            difficulty: byId("difficulty").value,
            duration: byId("duration").value
        };

        if (settings.role.length < 2 || Object.values(settings).some(v => !v)) {
            alert("Please complete all fields.");
            return;
        }["interviewSession", "interviewReport", "interviewAiReport"].forEach(
            key => sessionStorage.removeItem(key)
        );
        store("interviewSettings", settings);
        window.location.href = "interview-room.html";
    });
}

// ===== 2. INTERVIEW ROOM =====
if (byId("questionText")) {
    const settings = load("interviewSettings");

    if (!settings) {
        alert("Please set up your interview first.");
        window.location.href = "interview-setup.html";
    } else {
        startRoom(settings);
    }
}

function startRoom(settings) {
    const total = QUESTION_COUNT[settings.duration] || 5;
    const session = load("interviewSession") || {
        items: [],
        current: 0,
        endTime: Date.now() + Number(settings.duration) * 60000
    };
    let busy = false;

    const answerInput = byId("answerInput");
    const previousBtn = byId("previousBtn");
    const nextBtn = byId("nextBtn");
    const status = byId("answerStatus");

    answerInput.maxLength = 2000;

    const submitBtn = document.createElement("button");
    submitBtn.type = "button";
    submitBtn.className = "secondary-btn";
    submitBtn.textContent = "Get AI Feedback";
    nextBtn.before(submitBtn);

    const feedback = document.createElement("section");
    feedback.className = "answer-card";
    document
        .querySelector(".room-controls")
        .before(feedback);

    byId("roleDisplay").textContent = `${settings.role} | ${settings.type} Interview`;
    byId("totalQuestions").textContent = total;

    const save = () => store("interviewSession", session);
    const current = () => session.items[session.current];

    function render() {
        const item = current();

        byId("questionText").textContent = item
            ? item.question
            : (
                busy
                    ? "Preparing your question..."
                    : "Could not load the question."
            );
        byId("questionNumber").textContent = session.current + 1;
        byId("progressFill").style.width = ((session.current + 1) / total) * 100 + "%";

        answerInput.value = item
            ? item.answer
            : "";
        answerInput.readOnly = busy || !item;

        const text = answerInput
            .value
            .trim();
        byId("wordCount").textContent = (
            text
                ? text.split(/\s+/).length
                : 0
        ) + " words";

        previousBtn.disabled = busy || session.current === 0;
        submitBtn.disabled = busy || !item;
        nextBtn.disabled = busy || (!!item && session.current === total - 1);
        nextBtn.textContent = item
            ? "Next Question →"
            : "Retry";
        [previousBtn, submitBtn, nextBtn].forEach(
            button => button.style.opacity = button.disabled
                ? "0.4"
                : "1"
        );

        feedback.replaceChildren();
        const result = item && item.evaluation;
        feedback.hidden = !result;
        if (result) {
            addBlock(feedback, "Score", `${result.score} / 10`);
            addBlock(feedback, "Relevance", result.relevance);
            addBlock(feedback, "Correctness", result.correctness);
            addBlock(feedback, "Clarity", result.clarity);
            addBlock(feedback, "Missing concepts", result.missing_concepts);
            addBlock(feedback, "Suggestions", result.suggestions);
        }
    }

    async function run(message, task) {
        busy = true;
        status.textContent = message;
        render();
        try {
            await task();
            status.textContent = "Ready";
        } catch (error) {
            status.textContent = "Error";
            alert(error.message);
        }
        busy = false;
        save();
        render();
    }

    // Uses the AI follow-up once, then moves to a new topic
    async function addQuestion() {
        const last = session.items[session.items.length - 1];
        const followUp = last && !last.isFollowUp && last.evaluation && last.evaluation.follow_up_question;

        let question = followUp;
        if (!question) {
            const data = await callApi("question", {
                ...apiSettings(settings),
                previous_questions: session
                    .items
                    .map(i => i.question)
            });
            question = data.question;
        }

        session
            .items
            .push({
                question: question.slice(0, 1000),
                answer: "",
                isFollowUp: !!followUp
            });
        session.current = session.items.length - 1;
    }

    answerInput.addEventListener("input", () => {
        const item = current();
        if (!item) 
            return;
        item.answer = answerInput.value;
        delete item.evaluation;
        save();
        status.textContent = "Saved in session";
        render();
    });

    submitBtn.addEventListener("click", () => {
        const item = current();
        if (!item.answer.trim()) {
            alert("Please write an answer first.");
            return;
        }
        run("AI is evaluating...", async () => {
            item.evaluation = await callApi("evaluate", {
                ...apiSettings(settings),
                question: item.question,
                answer: item
                    .answer
                    .trim()
            });
        });
    });

    nextBtn.addEventListener("click", () => {
        if (session.current < session.items.length - 1) {
            session.current++;
            save();
            render();
        } else {
            run("Generating question...", addQuestion);
        }
    });

    previousBtn.addEventListener("click", () => {
        session.current--;
        save();
        render();
    });

    function finish() {
        clearInterval(timer);
        save();
        store("interviewReport", {
            role: settings.role,
            type: settings.type,
            duration: settings.duration,
            answered: session
                .items
                .filter(i => i.answer.trim())
                .length,
            total
        });
        window.location.href = "report.html";
    }

    byId("endInterviewBtn").addEventListener("click", () => {
        if (confirm("Are you sure you want to end this interview?")) 
            finish();
        }
    );

    function tick() {
        const left = Math.max(0, Math.round((session.endTime - Date.now()) / 1000));
        byId("timer").textContent = String(Math.floor(left / 60)).padStart(2, "0") +
                ":" + String(left % 60).padStart(2, "0");
        if (left === 0) {
            clearInterval(timer);
            alert("Your interview time is over.");
            finish();
        }
    }

    const timer = setInterval(tick, 1000);
    tick();
    save();

    if (session.items.length) 
        render();
    else 
        run("Generating question...", addQuestion);
    }

// ===== 3. REPORT PAGE =====
if (byId("reportRole")) {
    const savedId = new URLSearchParams(window.location.search).get("id");
    const summary = load("interviewReport");
    if (savedId) 
        showSavedReport(savedId);
    else if (summary) 
        showReport(summary);
    }

function createReportBox() {
    const box = document.createElement("section");
    (document.querySelector("main") || document.body).appendChild(box);
    return box;
}

function renderReport(box, report) {
    box.replaceChildren();
    addBlock(box, "Overall score", `${report.overall_score} / 10`);
    addBlock(box, "Summary", report.summary);
    addBlock(
        box,
        "Topic-wise feedback",
        report.topic_feedback.map(t => `${t.topic}: ${t.feedback}`)
    );
    addBlock(box, "Strengths", report.strengths);
    addBlock(box, "Areas for improvement", report.improvements);
    addBlock(box, "Recommended topics", report.recommended_topics);
}

// Reopens an interview saved in the database
async function showSavedReport(id) {
    const box = createReportBox();
    box.textContent = "Loading your report...";
    try {
        const saved = await callApi(`history/${encodeURIComponent(id)}`);

        byId("reportRole").textContent = saved.job_role;
        byId("reportType").textContent = saved.interview_type;
        byId("reportDuration").previousElementSibling.textContent = "Date";
        byId("reportDuration").textContent = new Date(saved.created_at).toLocaleDateString();
        byId("reportAnswered").textContent = saved.items.length;

        renderReport(box, saved.report);
        saved
            .items
            .forEach((item, index) => {
                addBlock(box, `Question ${index + 1}`, item.question);
                addBlock(box, "Your answer", item.answer);
                if (item.evaluation) {
                    addBlock(box, "Answer score", `${item.evaluation.score} / 10`);
                    addBlock(box, "Relevance", item.evaluation.relevance);
                    addBlock(box, "Correctness", item.evaluation.correctness);
                    addBlock(box, "Clarity", item.evaluation.clarity);
                    addBlock(box, "Missing concepts", item.evaluation.missing_concepts);
                    addBlock(box, "Suggestions", item.evaluation.suggestions);
                }
            });
    } catch (error) {
        box.textContent = error.message;
    }
}

async function showReport(summary) {
    byId("reportRole").textContent = summary.role;
    byId("reportType").textContent = summary.type;
    byId("reportDuration").textContent = summary.duration + " Minutes";
    byId("reportAnswered").textContent = `${summary.answered} / ${summary.total}`;

    const box = createReportBox();

    const items = (
        load("interviewSession")
            ?.items || []
    )
        .filter(i => i.answer.trim())
        .map(i => ({
            question: i.question,
            answer: i
                .answer
                .trim(),
            evaluation: i.evaluation || null
        }));

    if (!items.length) {
        box.textContent = "No answers to evaluate.";
        return;
    }

    let report = load("interviewAiReport");
    if (!report) {
        box.textContent = "AI is preparing your report. This can take a few minutes...";
        try {
            report = await callApi("report", {
                ...apiSettings(load("interviewSettings")),
                items
            });
            store("interviewAiReport", report);
        } catch (error) {
            box.textContent = `${error.message} Refresh the page to try again.`;
            return;
        }
    }

    renderReport(box, report);
}