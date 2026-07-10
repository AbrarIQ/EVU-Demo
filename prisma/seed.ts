/**
 * Demo seed for EVU Ventures: teams, users at every role level, meetings
 * with attendance, kanban tasks, and the contribution ledger derived from
 * completed work. Run with `npm run db:seed`. Idempotent: wipes and reseeds.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);

async function main() {
  await db.contribution.deleteMany();
  await db.attendanceRecord.deleteMany();
  await db.meeting.deleteMany();
  await db.task.deleteMany();
  await db.user.deleteMany();
  await db.team.deleteMany();

  const [growth, product, ops] = await Promise.all(
    ["Growth", "Product", "Operations"].map((name) => db.team.create({ data: { name } }))
  );

  const password = await bcrypt.hash("evu2026", 10);
  const mkUser = (
    name: string,
    email: string,
    role: string,
    teamId: string | null,
    title: string
  ) => db.user.create({ data: { name, email, role, teamId, title, passwordHash: password } });

  // C-suite (org-wide, no single team)
  const ceo = await mkUser("Abrar Shaikh", "ceo@evuventures.com", "EXEC", null, "CEO");
  const coo = await mkUser("Dana Whitfield", "coo@evuventures.com", "EXEC", null, "COO");
  const cfo = await mkUser("Marcus Lee", "cfo@evuventures.com", "EXEC", null, "CFO");

  // Managers
  const mGrowth = await mkUser("Priya Nair", "priya@evuventures.com", "MANAGER", growth.id, "Growth Lead");
  const mProduct = await mkUser("Jordan Reyes", "jordan@evuventures.com", "MANAGER", product.id, "Product Lead");
  const mOps = await mkUser("Sofia Marino", "sofia@evuventures.com", "MANAGER", ops.id, "Ops Lead");

  // Members
  const members = await Promise.all([
    mkUser("Alex Chen", "alex@evuventures.com", "MEMBER", growth.id, "Growth Associate"),
    mkUser("Bianca Torres", "bianca@evuventures.com", "MEMBER", growth.id, "Content"),
    mkUser("Chris Okafor", "chris@evuventures.com", "MEMBER", product.id, "Design"),
    mkUser("Divya Patel", "divya@evuventures.com", "MEMBER", product.id, "Engineering"),
    mkUser("Ethan Ross", "ethan@evuventures.com", "MEMBER", ops.id, "Finance"),
    mkUser("Fatima Khan", "fatima@evuventures.com", "MEMBER", ops.id, "Events"),
  ]);
  const [alex, bianca, chris, divya, ethan, fatima] = members;

  // ---- Kanban tasks ----------------------------------------------------
  type Seed = {
    title: string;
    team: string;
    assignee: string | null;
    status: string;
    points: number;
    doneDaysAgo?: number;
  };
  const tasks: Seed[] = [
    { title: "Q3 partnership outreach list", team: growth.id, assignee: alex.id, status: "DONE", points: 3, doneDaysAgo: 18 },
    { title: "Instagram launch campaign", team: growth.id, assignee: bianca.id, status: "DONE", points: 5, doneDaysAgo: 12 },
    { title: "Sponsor pitch deck v2", team: growth.id, assignee: mGrowth.id, status: "DONE", points: 3, doneDaysAgo: 7 },
    { title: "Newsletter #4 draft", team: growth.id, assignee: bianca.id, status: "REVIEW", points: 2 },
    { title: "Campus ambassador program", team: growth.id, assignee: alex.id, status: "IN_PROGRESS", points: 5 },
    { title: "Cold-email sequence for sponsors", team: growth.id, assignee: null, status: "BACKLOG", points: 2 },

    { title: "MVP onboarding flow", team: product.id, assignee: divya.id, status: "DONE", points: 8, doneDaysAgo: 15 },
    { title: "Brand style guide", team: product.id, assignee: chris.id, status: "DONE", points: 3, doneDaysAgo: 10 },
    { title: "User interviews (round 2)", team: product.id, assignee: mProduct.id, status: "DONE", points: 5, doneDaysAgo: 4 },
    { title: "Landing page redesign", team: product.id, assignee: chris.id, status: "IN_PROGRESS", points: 5 },
    { title: "Payments integration spike", team: product.id, assignee: divya.id, status: "REVIEW", points: 3 },
    { title: "Accessibility audit", team: product.id, assignee: null, status: "BACKLOG", points: 3 },

    { title: "Spring budget reconciliation", team: ops.id, assignee: ethan.id, status: "DONE", points: 5, doneDaysAgo: 20 },
    { title: "Demo day venue booking", team: ops.id, assignee: fatima.id, status: "DONE", points: 3, doneDaysAgo: 9 },
    { title: "Reimbursement policy doc", team: ops.id, assignee: mOps.id, status: "DONE", points: 2, doneDaysAgo: 5 },
    { title: "Vendor contracts review", team: ops.id, assignee: ethan.id, status: "IN_PROGRESS", points: 3 },
    { title: "Fall recruiting timeline", team: ops.id, assignee: fatima.id, status: "IN_PROGRESS", points: 2 },
    { title: "Equipment inventory", team: ops.id, assignee: null, status: "BACKLOG", points: 1 },
  ];

  for (const t of tasks) {
    const completedAt = t.doneDaysAgo !== undefined ? daysAgo(t.doneDaysAgo) : null;
    const task = await db.task.create({
      data: {
        title: t.title,
        teamId: t.team,
        assigneeId: t.assignee,
        status: t.status,
        points: t.points,
        createdById: ceo.id,
        createdAt: daysAgo((t.doneDaysAgo ?? 0) + 10),
        completedAt,
      },
    });
    if (completedAt && t.assignee) {
      await db.contribution.create({
        data: {
          userId: t.assignee,
          type: "TASK_COMPLETED",
          points: t.points,
          note: `Completed “${t.title}”`,
          taskId: task.id,
          createdAt: completedAt,
        },
      });
    }
  }

  // ---- Meetings & attendance -------------------------------------------
  const everyone = [ceo, coo, cfo, mGrowth, mProduct, mOps, ...members];
  const teamRoster: Record<string, typeof everyone> = {
    [growth.id]: [mGrowth, alex, bianca],
    [product.id]: [mProduct, chris, divya],
    [ops.id]: [mOps, ethan, fatima],
  };

  const meetingSeeds = [
    { title: "All-hands: June kickoff", teamId: null as string | null, days: 21, by: ceo.id },
    { title: "All-hands: July kickoff", teamId: null, days: 7, by: ceo.id },
    { title: "Growth weekly sync", teamId: growth.id, days: 10, by: mGrowth.id },
    { title: "Growth weekly sync", teamId: growth.id, days: 3, by: mGrowth.id },
    { title: "Product weekly sync", teamId: product.id, days: 9, by: mProduct.id },
    { title: "Product weekly sync", teamId: product.id, days: 2, by: mProduct.id },
    { title: "Ops weekly sync", teamId: ops.id, days: 8, by: mOps.id },
    { title: "Ops weekly sync", teamId: ops.id, days: 1, by: mOps.id },
  ];

  let flip = 0;
  for (const m of meetingSeeds) {
    const meeting = await db.meeting.create({
      data: { title: m.title, teamId: m.teamId, date: daysAgo(m.days), createdById: m.by },
    });
    const roster = m.teamId ? teamRoster[m.teamId] : everyone;
    for (const person of roster) {
      flip++;
      const status = flip % 7 === 0 ? "ABSENT" : flip % 5 === 0 ? "LATE" : "PRESENT";
      await db.attendanceRecord.create({
        data: { meetingId: meeting.id, userId: person.id, status },
      });
      if (status === "PRESENT" || status === "LATE") {
        await db.contribution.create({
          data: {
            userId: person.id,
            type: "MEETING_ATTENDED",
            points: 1,
            note: `Attended “${m.title}”`,
            meetingId: meeting.id,
            createdAt: daysAgo(m.days),
          },
        });
      }
    }
  }

  // A couple of manual contributions so the ledger shows all three types
  await db.contribution.create({
    data: {
      userId: fatima.id,
      type: "MANUAL",
      points: 3,
      note: "Organized last-minute volunteer shift for demo day",
      createdAt: daysAgo(6),
    },
  });
  await db.contribution.create({
    data: {
      userId: alex.id,
      type: "MANUAL",
      points: 2,
      note: "Represented EVU at the entrepreneurship fair",
      createdAt: daysAgo(2),
    },
  });

  console.log("Seeded EVU Ventures demo data.");
  console.log("Login: ceo@evuventures.com / evu2026 (same password for all demo users)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
