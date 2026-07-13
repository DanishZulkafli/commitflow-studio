const STORAGE_KEY = "commitflow_studio_data_v1";

const defaultState = {
  projects: [
    {
      id: "p1",
      name: "hello-streamlit",
      category: "Learning Project",
      description: "A simple Python Streamlit project that can be improved with better UI, README, screenshots and deployment guide.",
      ui: 55,
      docs: 45,
      tests: 20,
      impact: 50
    },
    {
      id: "p2",
      name: "ecopulse-ai-carbon-habit-coach",
      category: "AI App",
      description: "A smart carbon footprint and eco-habit tracker that monitors sustainable actions and provides AI-style recommendations.",
      ui: 82,
      docs: 70,
      tests: 35,
      impact: 88
    },
    {
      id: "p3",
      name: "researchmate-ai-literature-planner",
      category: "AI App",
      description: "A research planner app that helps users organize papers, track research gaps and build AI-style research plans.",
      ui: 78,
      docs: 68,
      tests: 30,
      impact: 86
    }
  ],

  tasks: [
    {
      id: "t1",
      projectId: "p1",
      title: "Add full README with setup steps and screenshots",
      due: "",
      points: 3,
      stage: "doing"
    },
    {
      id: "t2",
      projectId: "p2",
      title: "Improve dashboard cards and add carbon score explanation",
      due: "",
      points: 5,
      stage: "backlog"
    },
    {
      id: "t3",
      projectId: "p3",
      title: "Add export research plan feature",
      due: "",
      points: 5,
      stage: "done"
    }
  ],

  commits: {}
};

let state = loadState();

const $ = (id) => document.getElementById(id);

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return JSON.parse(JSON.stringify(defaultState));
  }

  try {
    return JSON.parse(saved);
  } catch (error) {
    return JSON.parse(JSON.stringify(defaultState));
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getProjectById(id) {
  return state.projects.find((project) => project.id === id);
}

function getProjectTasks(projectId) {
  return state.tasks.filter((task) => task.projectId === projectId);
}

function calculateHealth(project) {
  const tasks = getProjectTasks(project.id);
  const completedTasks = tasks.filter((task) => task.stage === "done").length;
  const taskScore = tasks.length ? (completedTasks / tasks.length) * 100 : 50;

  const score =
    Number(project.ui) * 0.2 +
    Number(project.docs) * 0.24 +
    Number(project.tests) * 0.18 +
    Number(project.impact) * 0.22 +
    taskScore * 0.16;

  return Math.round(score);
}

function countPlannedCommits() {
  return Object.values(state.commits).reduce((sum, count) => sum + Number(count), 0);
}

function renderStats() {
  const totalProjects = state.projects.length;

  const averageHealth = totalProjects
    ? Math.round(
        state.projects.reduce((sum, project) => sum + calculateHealth(project), 0) / totalProjects
      )
    : 0;

  const openTasks = state.tasks.filter((task) => task.stage !== "done").length;

  $("totalProjects").textContent = totalProjects;
  $("averageHealth").textContent = `${averageHealth}%`;
  $("openTasks").textContent = openTasks;
  $("plannedCommits").textContent = countPlannedCommits();

  const nextTask =
    state.tasks.find((task) => task.stage === "doing") ||
    state.tasks.find((task) => task.stage === "backlog");

  $("todayFocus").textContent = nextTask ? nextTask.title : "Create one useful commit";
}

function renderProjectOptions() {
  const taskProject = $("taskProject");
  taskProject.innerHTML = "";

  state.projects.forEach((project) => {
    const option = document.createElement("option");
    option.value = project.id;
    option.textContent = project.name;
    taskProject.appendChild(option);
  });
}

function renderProjects() {
  const list = $("projectList");
  const searchValue = $("searchInput").value.toLowerCase().trim();
  const categoryValue = $("categoryFilter").value;

  const filteredProjects = state.projects.filter((project) => {
    const matchesSearch =
      project.name.toLowerCase().includes(searchValue) ||
      project.description.toLowerCase().includes(searchValue) ||
      project.category.toLowerCase().includes(searchValue);

    const matchesCategory =
      categoryValue === "All" || project.category === categoryValue;

    return matchesSearch && matchesCategory;
  });

  if (!filteredProjects.length) {
    list.innerHTML = `<div class="empty">No repositories found. Add a new repository above.</div>`;
    return;
  }

  list.innerHTML = filteredProjects
    .map((project) => {
      const health = calculateHealth(project);
      const tasks = getProjectTasks(project.id);
      const doneTasks = tasks.filter((task) => task.stage === "done").length;

      return `
        <article class="project-card">
          <div class="project-top">
            <div>
              <h3>${escapeHTML(project.name)}</h3>
              <p>${escapeHTML(project.description)}</p>

              <div class="tag-row">
                <span class="tag">${escapeHTML(project.category)}</span>
                <span class="tag">${tasks.length} tasks</span>
                <span class="tag">${doneTasks} done</span>
              </div>
            </div>

            <div class="project-actions">
              <button class="secondary-btn" data-action="boostDocs" data-id="${project.id}">Improve Docs</button>
              <button class="secondary-btn" data-action="boostTests" data-id="${project.id}">Add Tests</button>
              <button class="danger-btn" data-action="deleteProject" data-id="${project.id}">Delete</button>
            </div>
          </div>

          <div class="health-wrap">
            <div class="health-label">
              <span>Repository Health</span>
              <span>${health}%</span>
            </div>

            <div class="health-bar">
              <div class="health-fill" style="width: ${health}%"></div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderTasks() {
  const stages = {
    backlog: $("backlogTasks"),
    doing: $("doingTasks"),
    done: $("doneTasks")
  };

  Object.values(stages).forEach((container) => {
    container.innerHTML = "";
  });

  const stageLabels = {
    backlog: "Backlog",
    doing: "In Progress",
    done: "Done"
  };

  Object.keys(stages).forEach((stage) => {
    const tasks = state.tasks.filter((task) => task.stage === stage);

    if (!tasks.length) {
      stages[stage].innerHTML = `<div class="empty">No ${stageLabels[stage]} tasks.</div>`;
      return;
    }

    stages[stage].innerHTML = tasks
      .map((task) => {
        const project = getProjectById(task.projectId);

        return `
          <article class="task-card">
            <h4>${escapeHTML(task.title)}</h4>
            <p>
              ${project ? escapeHTML(project.name) : "Unknown project"}
              ${task.due ? ` • Due ${escapeHTML(task.due)}` : ""}
              • ${task.points} point${Number(task.points) > 1 ? "s" : ""}
            </p>

            <div class="task-actions">
              ${
                stage !== "backlog"
                  ? `<button class="secondary-btn" data-action="moveTask" data-stage="backlog" data-id="${task.id}">Backlog</button>`
                  : ""
              }

              ${
                stage !== "doing"
                  ? `<button class="secondary-btn" data-action="moveTask" data-stage="doing" data-id="${task.id}">Doing</button>`
                  : ""
              }

              ${
                stage !== "done"
                  ? `<button class="secondary-btn" data-action="moveTask" data-stage="done" data-id="${task.id}">Done</button>`
                  : ""
              }

              <button class="danger-btn" data-action="deleteTask" data-id="${task.id}">Delete</button>
            </div>
          </article>
        `;
      })
      .join("");
  });
}

function toDateKey(date) {
  return date.toISOString().slice(0, 10);
}

function renderCalendar() {
  const grid = $("calendarGrid");
  grid.innerHTML = "";

  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - 55);

  for (let index = 0; index < 56; index++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + index);

    const key = toDateKey(date);
    const count = Number(state.commits[key] || 0);
    const level = Math.min(count, 4);

    const day = document.createElement("button");
    day.className = `day level-${level}`;
    day.title = `${key}: ${count} planned commit${count === 1 ? "" : "s"}`;
    day.setAttribute("aria-label", day.title);
    day.dataset.date = key;

    day.addEventListener("click", () => {
      const current = Number(state.commits[key] || 0);
      const next = current >= 4 ? 0 : current + 1;

      if (next === 0) {
        delete state.commits[key];
      } else {
        state.commits[key] = next;
      }

      saveState();
      renderAll();
    });

    grid.appendChild(day);
  }
}

function generateIdea() {
  const ideas = [
    {
      title: "DevDocs AI Assistant",
      tags: ["documentation", "developer-tool", "ai-style", "productivity"],
      description:
        "A smart documentation helper that lets developers paste project notes and generate README sections, setup guides, changelogs and feature descriptions."
    },
    {
      title: "BugTrail Issue Tracker",
      tags: ["issue-tracker", "kanban", "debugging", "team-tool"],
      description:
        "A lightweight issue tracker for developers to record bugs, steps to reproduce, severity, screenshots, fixes and release status."
    },
    {
      title: "PortfolioPulse Dashboard",
      tags: ["portfolio", "github", "analytics", "career"],
      description:
        "A portfolio improvement dashboard that tracks project quality, screenshots, README status, live demo links and recruiter-friendly descriptions."
    },
    {
      title: "StudySprint Planner",
      tags: ["study", "roadmap", "habit-tracker", "learning"],
      description:
        "A learning planner for students and developers to break courses into weekly goals, track practice hours and generate revision plans."
    },
    {
      title: "WebCheck SEO Scanner",
      tags: ["seo", "web-development", "audit", "frontend"],
      description:
        "A frontend-only website audit checklist that helps users check page title, meta description, headings, image alt text, links and performance notes."
    },
    {
      title: "LaunchKit Startup Planner",
      tags: ["startup", "planning", "business", "dashboard"],
      description:
        "A startup idea planner that helps users define problem, solution, target users, MVP features, pricing, launch tasks and marketing channels."
    }
  ];

  const idea = ideas[Math.floor(Math.random() * ideas.length)];

  $("ideaTitle").textContent = idea.title;
  $("ideaDescription").textContent = idea.description;
  $("ideaTags").innerHTML = idea.tags.map((tag) => `<span class="tag">${tag}</span>`).join("");
}

function generateCommitMessage() {
  const type = $("commitType").value;
  const module = slugify($("commitModule").value || "app");
  const action = $("commitAction").value.trim() || "improve application flow";

  const cleanAction = action.charAt(0).toLowerCase() + action.slice(1);

  const message = `${type}(${module}): ${cleanAction}`;

  $("commitOutput").textContent = message;
}

function buildReport() {
  const totalProjects = state.projects.length;
  const averageHealth = totalProjects
    ? Math.round(
        state.projects.reduce((sum, project) => sum + calculateHealth(project), 0) / totalProjects
      )
    : 0;

  const backlog = state.tasks.filter((task) => task.stage === "backlog");
  const doing = state.tasks.filter((task) => task.stage === "doing");
  const done = state.tasks.filter((task) => task.stage === "done");

  const projectRows = state.projects
    .map((project) => {
      return `| ${project.name} | ${project.category} | ${calculateHealth(project)}% | ${getProjectTasks(project.id).length} |`;
    })
    .join("\n");

  const taskRows = state.tasks
    .map((task) => {
      const project = getProjectById(task.projectId);
      return `- [${task.stage === "done" ? "x" : " "}] ${task.title} — ${project ? project.name : "Unknown project"} (${task.stage})`;
    })
    .join("\n");

  const report = `# Weekly GitHub Improvement Plan

## Summary

| Metric | Value |
|---|---:|
| Total Repositories | ${totalProjects} |
| Average Repository Health | ${averageHealth}% |
| Open Tasks | ${backlog.length + doing.length} |
| Completed Tasks | ${done.length} |
| Planned Commits | ${countPlannedCommits()} |

## Repository Health

| Repository | Category | Health | Tasks |
|---|---|---:|---:|
${projectRows || "| No repositories yet | - | - | - |"}

## Task Plan

${taskRows || "No tasks available yet."}

## Recommended GitHub Actions This Week

1. Improve at least one README file.
2. Add screenshots or demo preview to one repository.
3. Add meaningful project description and topics.
4. Fix one UI issue or small bug.
5. Commit consistently instead of uploading everything in one day.

## Suggested Commit Message Examples

- docs(readme): improve project setup instructions
- feat(dashboard): add repository health summary cards
- fix(layout): improve responsive mobile view
- chore(project): organize files and clean unused code
- style(ui): polish dashboard spacing and typography
`;

  $("reportOutput").value = report;
}

function copyText(value) {
  navigator.clipboard.writeText(value).then(() => {
    alert("Copied successfully.");
  });
}

function renderAll() {
  renderStats();
  renderProjectOptions();
  renderProjects();
  renderTasks();
  renderCalendar();
}

$("projectForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const newProject = {
    id: uid("p"),
    name: $("projectName").value.trim(),
    category: $("projectCategory").value,
    description: $("projectDescription").value.trim(),
    ui: Number($("projectUi").value),
    docs: Number($("projectDocs").value),
    tests: Number($("projectTests").value),
    impact: Number($("projectImpact").value)
  };

  state.projects.unshift(newProject);
  saveState();

  event.target.reset();
  $("projectUi").value = 70;
  $("projectDocs").value = 60;
  $("projectTests").value = 40;
  $("projectImpact").value = 75;

  renderAll();
});

$("taskForm").addEventListener("submit", (event) => {
  event.preventDefault();

  if (!state.projects.length) {
    alert("Please add a repository first.");
    return;
  }

  const newTask = {
    id: uid("t"),
    projectId: $("taskProject").value,
    title: $("taskTitle").value.trim(),
    due: $("taskDue").value,
    points: Number($("taskPoints").value),
    stage: "backlog"
  };

  state.tasks.unshift(newTask);
  saveState();

  $("taskTitle").value = "";
  $("taskDue").value = "";
  $("taskPoints").value = "1";

  renderAll();
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");

  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === "deleteProject") {
    const project = getProjectById(id);

    if (!project) return;

    const confirmed = confirm(`Delete ${project.name}? Related tasks will also be deleted.`);

    if (!confirmed) return;

    state.projects = state.projects.filter((item) => item.id !== id);
    state.tasks = state.tasks.filter((task) => task.projectId !== id);
    saveState();
    renderAll();
  }

  if (action === "boostDocs") {
    const project = getProjectById(id);

    if (!project) return;

    project.docs = Math.min(100, Number(project.docs) + 10);

    state.tasks.unshift({
      id: uid("t"),
      projectId: id,
      title: "Improve README, screenshots, setup guide and project explanation",
      due: "",
      points: 3,
      stage: "backlog"
    });

    saveState();
    renderAll();
  }

  if (action === "boostTests") {
    const project = getProjectById(id);

    if (!project) return;

    project.tests = Math.min(100, Number(project.tests) + 10);

    state.tasks.unshift({
      id: uid("t"),
      projectId: id,
      title: "Add testing checklist and verify main app features",
      due: "",
      points: 3,
      stage: "backlog"
    });

    saveState();
    renderAll();
  }

  if (action === "moveTask") {
    const task = state.tasks.find((item) => item.id === id);

    if (!task) return;

    task.stage = button.dataset.stage;
    saveState();
    renderAll();
  }

  if (action === "deleteTask") {
    state.tasks = state.tasks.filter((task) => task.id !== id);
    saveState();
    renderAll();
  }
});

$("searchInput").addEventListener("input", renderProjects);
$("categoryFilter").addEventListener("change", renderProjects);

$("generateIdeaBtn").addEventListener("click", generateIdea);

$("generateCommitBtn").addEventListener("click", generateCommitMessage);

$("copyCommitBtn").addEventListener("click", () => {
  const value = $("commitOutput").textContent;

  if (!value || value === "Your commit message will appear here.") {
    alert("Please generate a commit message first.");
    return;
  }

  copyText(value);
});

$("generateReportBtn").addEventListener("click", buildReport);

$("copyReportBtn").addEventListener("click", () => {
  const value = $("reportOutput").value;

  if (!value.trim()) {
    alert("Please generate the report first.");
    return;
  }

  copyText(value);
});

$("resetCalendarBtn").addEventListener("click", () => {
  const confirmed = confirm("Reset your planned contribution calendar?");

  if (!confirmed) return;

  state.commits = {};
  saveState();
  renderAll();
});

$("resetAppBtn").addEventListener("click", () => {
  const confirmed = confirm("Reset all app data back to sample data?");

  if (!confirmed) return;

  localStorage.removeItem(STORAGE_KEY);
  state = loadState();
  renderAll();
});

generateIdea();
renderAll();
