// Fills the database with a demo account and sample data.
// Run:  npm run seed
// Login: demo@devspace.dev / demo1234
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const Project = require("./models/Project");
const Task = require("./models/Task");
const Bug = require("./models/Bug");
const Activity = require("./models/Activity");
const Notification = require("./models/Notification");
const { CURRENT_POLICY_VERSION } = require("./utils/helpers");

const day = 86400000;
const ago = (d) => new Date(Date.now() - d * day);
const ahead = (d) => new Date(Date.now() + d * day);

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected. Removing old demo data...");

  const old = await User.findOne({ email: "demo@devspace.dev" });
  if (old) {
    await Promise.all([Project, Task, Bug, Activity, Notification].map((M) => M.deleteMany({ owner: old._id })));
    await old.deleteOne();
  }

  const user = await User.create({
    name: "Ghulam Mustafa",
    username: "ghulam.dev",
    email: "demo@devspace.dev",
    password: "demo1234",
    accountRole: "developer",
    jobTitle: "Full Stack Developer",
    isActive: true,
    bio: "BSCS student building full-stack web apps with Next.js, Express and MongoDB.",
    termsAcceptedVersion: CURRENT_POLICY_VERSION,
    termsAcceptedAt: new Date(),
  });
  const owner = user._id;

  const projects = await Project.insertMany([
    { owner, name: "DevSpace App", description: "Developer management platform with tasks, bugs and a live dashboard.", category: "Full Stack", technologies: ["Next.js", "Express", "MongoDB"], status: "In Progress", startDate: ago(90), deadline: ahead(30) },
    { owner, name: "Student Management", description: "Manage student records, attendance and results.", category: "Web App", technologies: ["React", "Node.js"], status: "In Progress", startDate: ago(120), deadline: ahead(5) },
    { owner, name: "E-Commerce Store", description: "Online store with cart, checkout and admin panel.", category: "Full Stack", technologies: ["Next.js", "Stripe", "MongoDB"], status: "In Progress", startDate: ago(150), deadline: ahead(45) },
    { owner, name: "Weather App", description: "Live weather forecast using a public weather API.", category: "Mobile App", technologies: ["React Native"], status: "Completed", startDate: ago(200), deadline: ago(20) },
    { owner, name: "AI Study Assistant", description: "Chat assistant that answers course questions.", category: "AI / ML", technologies: ["Python", "FastAPI"], status: "On Hold", startDate: ago(60), deadline: ahead(70) },
    { owner, name: "Portfolio Website", description: "Personal portfolio showing projects and skills.", category: "Frontend", technologies: ["HTML", "CSS", "JavaScript"], status: "Planning", startDate: ago(5), deadline: ahead(60) },
  ]);
  const [devspace, student, shop, weather, ai, portfolio] = projects;

  // Completed tasks spread over the last 7 months so the charts have data
  const doneTitles = [
    "Setup Next.js project", "Design login page", "Connect MongoDB", "Create user model", "Build register API",
    "Design dashboard layout", "Add JWT middleware", "Project CRUD API", "Projects page UI", "Weather API integration",
    "Forecast screen", "Cart page", "Product listing", "Admin product form", "Attendance table",
    "Results report", "Student search", "Navbar component", "Footer component", "Theme toggle",
  ];
  const projectCycle = [devspace, devspace, devspace, weather, shop, student];
  const completed = doneTitles.map((title, i) => {
    const when = ago(3 + i * 10);
    return {
      owner, project: projectCycle[i % projectCycle.length]._id, title, status: "Completed",
      priority: ["Low", "Medium", "High"][i % 3], dueDate: when, completedAt: when, createdAt: ago(10 + i * 10), updatedAt: when,
    };
  });

  const open = [
    { title: "Build auth API with JWT refresh", project: devspace, status: "In Progress", priority: "Urgent", dueDate: ahead(1) },
    { title: "Student registration form", project: student, status: "In Progress", priority: "High", dueDate: ahead(3) },
    { title: "Cart checkout flow", project: shop, status: "In Progress", priority: "Medium", dueDate: ahead(5) },
    { title: "Create database schema diagram", project: devspace, status: "To Do", priority: "High", dueDate: ahead(7) },
    { title: "Design profile page", project: devspace, status: "To Do", priority: "Medium", dueDate: ahead(6) },
    { title: "Write API documentation", project: shop, status: "To Do", priority: "Low", dueDate: ahead(9) },
    { title: "Add search to projects page", project: devspace, status: "To Do", priority: "Medium", dueDate: ahead(12) },
    { title: "Collect training questions", project: ai, status: "To Do", priority: "Low", dueDate: ahead(20) },
    { title: "Pick portfolio colour scheme", project: portfolio, status: "To Do", priority: "Low", dueDate: ahead(14) },
  ].map((t) => ({ ...t, owner, project: t.project._id, description: "" }));

  await Task.insertMany([...completed, ...open]);

  await Bug.insertMany([
    { owner, project: devspace._id, title: "Login button not responding", description: "Clicking Login does nothing on Safari.", stepsToReproduce: "1. Open /login in Safari\n2. Enter email and password\n3. Click Login", expectedResult: "User is logged in and sent to the dashboard", actualResult: "Nothing happens", severity: "Critical", priority: "Urgent", status: "Open" },
    { owner, project: shop._id, title: "Cart total wrong after refresh", description: "Total resets to 0 when the page reloads.", severity: "High", priority: "High", status: "In Progress" },
    { owner, project: devspace._id, title: "Dashboard stats not updating", description: "Stats show old values after adding a task.", severity: "High", priority: "High", status: "Open" },
    { owner, project: portfolio._id, title: "Navbar overlaps on mobile", description: "Menu covers the page title under 400px.", severity: "Low", priority: "Low", status: "Resolved", resolvedAt: ago(4) },
    { owner, project: student._id, title: "API timeout on large uploads", description: "Upload fails for files above 5 MB.", severity: "Medium", priority: "Medium", status: "In Progress" },
    { owner, project: student._id, title: "Wrong date format in reports", description: "Shows MM/DD instead of DD/MM.", severity: "Low", priority: "Low", status: "Closed", resolvedAt: ago(9) },
    { owner, project: weather._id, title: "Icons missing on slow network", description: "Weather icons fail to load on 3G.", severity: "Medium", priority: "Medium", status: "Resolved", resolvedAt: ago(15) },
  ]);

  await Activity.insertMany([
    { owner, type: "task", action: "status", message: "Completed task “Setup Next.js project”", createdAt: ago(0.01) },
    { owner, type: "bug", action: "created", message: "Reported bug “Login button not responding” in DevSpace App", createdAt: ago(0.05) },
    { owner, type: "project", action: "created", message: "Created project “Portfolio Website”", createdAt: ago(0.3) },
    { owner, type: "task", action: "status", message: "Moved to In Progress: task “Cart checkout flow”", createdAt: ago(1) },
    { owner, type: "bug", action: "status", message: "Bug “Navbar overlaps on mobile” is now Resolved", createdAt: ago(2), read: true },
  ]);

  await Notification.insertMany([
    { owner, type: "project", title: "Project created", message: "Project “Portfolio Website” was created.", link: `/projects/${portfolio._id}`, createdAt: ago(0.3) },
    { owner, type: "task", title: "Task completed", message: "Task “Setup Next.js project” was marked Completed.", link: "/tasks", createdAt: ago(0.01) },
    { owner, type: "bug", title: "Bug reported", message: "Critical bug “Login button not responding” reported in DevSpace App.", link: "/bugs", createdAt: ago(0.05) },
  ]);

  console.log("Demo data created. Log in with demo@devspace.dev / demo1234");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
