const read = key => JSON.parse(sessionStorage.getItem(key) || "null");
const set = (id, text) => {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
};
const user = read("interviewaiUser");

if (!user) {
    window.location.href = "login.html";
} else {
    const name = user.name || "User";
    set("userName", name);
    set("welcomeName", name);
    set("userAvatar", name.charAt(0).toUpperCase());

    const last = read("interviewReport");
    const ai = read("interviewAiReport");
    if (last) {
        set("lastRole", last.role);
        set("lastAnswered", `${last.answered} / ${last.total}`);
    }
    if (ai) set("lastScore", `${ai.overall_score} / 10`);
}

document.getElementById("logoutBtn").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "login.html";
});

const roleInput = document.getElementById("jobRole");
const chosenRole = new URLSearchParams(window.location.search).get("role");
if (roleInput && chosenRole) roleInput.value = chosenRole;

// Past interviews from the database (dashboard page only)
const historyList = document.getElementById("historyList");

async function showHistory() {
    try {
        const rows = await callApi("history");
        if (!rows.length) {
            historyList.textContent = "No saved interviews yet.";
            return;
        }

                historyList.replaceChildren(...rows.map(row => {
            const link = document.createElement("a");
            link.className = "history-item";
            link.href = `report.html?id=${row.id}`;

            const title = document.createElement("strong");
            title.textContent = row.job_role;

            const info = document.createElement("small");
            const date = new Date(row.created_at).toLocaleDateString();
            info.textContent = `${row.interview_type} | ${row.overall_score}/10 | ${date}`;

            link.append(title, info);
            return link;
        }));

        // The top cards show the newest saved interview
        set("lastScore", `${rows[0].overall_score} / 10`);
        set("lastRole", rows[0].job_role);
        const latest = await callApi(`history/${rows[0].id}`);
        set("lastAnswered", latest.items.length);
    } catch (error) {
        historyList.textContent = error.message;
    }
}

if (user && historyList) showHistory();