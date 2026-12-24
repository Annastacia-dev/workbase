/**
 * Creates "Savanna Foods Group", a made-up company in four countries, with
 * branches, nested departments, employees and reporting lines.
 * It never touches existing data, and stops if the demo is already there.
 */
import { randomUUID } from "node:crypto";
import {
  PrismaClient,
  type BranchType,
  type EmployeeStatus,
  type EmploymentType,
  type Prisma,
} from "@prisma/client";

const SLUG = "savanna-foods-group-demo";
const DOMAIN = "savannafoods.example";

type Person = {
  name: string;
  title: string;
  type?: EmploymentType;
  status?: EmployeeStatus;
  /** Defaults to the department's head, or for a head, the one above them. */
  reportsTo?: string;
  dotted?: string;
};
type Unit = { name: string; lead: Person; people?: Person[]; units?: Unit[] };
type Office = {
  name: string;
  type: BranchType;
  country: string;
  city: string;
  units: Unit[];
};

const p = (name: string, title: string, more: Partial<Person> = {}): Person => ({
  name,
  title,
  ...more,
});
const contract = { type: "CONTRACT" } as const;
const casual = { type: "CASUAL" } as const;

const CEO = "Wanjiru Kamau";
const CFO = "Daniel Otieno";
const COO = "Halima Yusuf";
const CHRO = "Grace Mutua";

const OFFICES: Office[] = [
  {
    name: "Nairobi Head Office",
    type: "HEAD_OFFICE",
    country: "KE",
    city: "Nairobi",
    units: [
      {
        name: "Executive Office",
        lead: p(CEO, "Group Chief Executive Officer"),
        people: [p("Kevin Njoroge", "Executive Assistant")],
        units: [
          {
            name: "Legal & Compliance",
            lead: p("Faith Chebet", "Group Legal Counsel"),
            people: [p("Brian Kiplagat", "Compliance Officer")],
          },
        ],
      },
      {
        name: "Finance",
        lead: p(CFO, "Group Chief Financial Officer", { reportsTo: CEO }),
        units: [
          {
            name: "Accounting",
            lead: p("Lucy Wambui", "Group Financial Controller"),
            people: [p("Samuel Kariuki", "Senior Accountant")],
            units: [
              {
                name: "Accounts Payable",
                lead: p("Mercy Akinyi", "Accounts Payable Supervisor"),
                people: [
                  p("Dennis Mwangi", "Accounts Payable Clerk"),
                  p("Ruth Nyambura", "Accounts Payable Clerk", contract),
                ],
              },
              {
                name: "Accounts Receivable",
                lead: p("Victor Ouma", "Accounts Receivable Supervisor"),
                people: [p("Joyce Wairimu", "Credit Control Officer")],
              },
            ],
          },
          {
            name: "Payroll",
            lead: p("Esther Naliaka", "Payroll Manager", { dotted: CHRO }),
            people: [p("Collins Barasa", "Payroll Officer")],
          },
        ],
      },
      {
        name: "People & Culture",
        lead: p(CHRO, "Chief People Officer", { reportsTo: CEO }),
        units: [
          {
            name: "Talent Acquisition",
            lead: p("Ian Maina", "Talent Acquisition Manager"),
            people: [p("Sharon Jepkosgei", "Recruiter", contract)],
          },
          {
            name: "Learning & Development",
            lead: p("Agnes Moraa", "Learning Manager", { status: "ON_LEAVE" }),
          },
        ],
      },
      {
        name: "Technology",
        lead: p("Peter Kimani", "Chief Technology Officer", { reportsTo: CEO }),
        units: [
          {
            name: "Software Engineering",
            lead: p("Linda Atieno", "Engineering Manager"),
            people: [
              p("George Mutiso", "Senior Software Engineer"),
              p("Naomi Cherono", "Software Engineer"),
              p("Felix Odhiambo", "Software Engineer", contract),
            ],
          },
          {
            name: "IT Support",
            lead: p("Hassan Abdi", "IT Support Lead"),
            people: [p("Caroline Muthoni", "IT Support Technician")],
          },
        ],
      },
      {
        name: "Operations",
        lead: p(COO, "Chief Operating Officer", { reportsTo: CEO }),
        units: [
          {
            name: "Procurement",
            lead: p("Stephen Wekesa", "Procurement Manager"),
            people: [p("Irene Kendi", "Procurement Officer")],
          },
        ],
      },
      {
        name: "Kenya Country Office",
        lead: p("Joseph Kiprono", "Country Manager, Kenya", { reportsTo: COO }),
        people: [p("Beatrice Nduta", "HR Manager, Kenya", { dotted: CHRO })],
      },
    ],
  },
  {
    name: "Mombasa Regional Office",
    type: "REGIONAL_OFFICE",
    country: "KE",
    city: "Mombasa",
    units: [
      {
        name: "Branch Management",
        lead: p("Ali Mwinyi", "Regional Manager, Coast", {
          reportsTo: "Joseph Kiprono",
        }),
        people: [p("Zainab Omar", "Office Administrator")],
      },
      {
        name: "Logistics",
        lead: p("James Mwadime", "Logistics Manager", { reportsTo: "Ali Mwinyi" }),
        units: [
          {
            name: "Warehouse",
            lead: p("Mwanaisha Juma", "Warehouse Supervisor"),
            people: [
              p("Hamisi Bakari", "Forklift Operator"),
              p("Rehema Said", "Warehouse Loader", casual),
              p("Kassim Athman", "Warehouse Loader", casual),
              p("John Charo", "Warehouse Loader", casual),
            ],
          },
          {
            name: "Transport",
            lead: p("Patrick Mutinda", "Fleet Supervisor"),
            people: [
              p("Moses Katana", "Truck Driver"),
              p("Simon Kazungu", "Truck Driver", contract),
            ],
          },
        ],
      },
    ],
  },
  {
    name: "Kisumu Branch",
    type: "BRANCH",
    country: "KE",
    city: "Kisumu",
    units: [
      {
        name: "Branch Management",
        lead: p("Millicent Adhiambo", "Branch Manager, Kisumu", {
          reportsTo: "Joseph Kiprono",
        }),
      },
      {
        name: "Sales",
        lead: p("Tom Onyango", "Sales Supervisor", {
          reportsTo: "Millicent Adhiambo",
        }),
        people: [
          p("Lilian Achieng", "Sales Representative"),
          p("Erick Omondi", "Sales Representative", contract),
          p("Pauline Anyango", "Merchandiser", casual),
        ],
      },
    ],
  },
  {
    name: "Kampala Head Office",
    type: "HEAD_OFFICE",
    country: "UG",
    city: "Kampala",
    units: [
      {
        name: "Country Management",
        lead: p("Robert Ssemakula", "Country Manager, Uganda", {
          reportsTo: COO,
        }),
        people: [
          p("Sarah Nakato", "Finance Manager, Uganda", { dotted: CFO }),
          p("Doreen Namugga", "HR Manager, Uganda", { dotted: CHRO }),
        ],
      },
      {
        name: "Sales & Marketing",
        lead: p("Ivan Mugisha", "Sales Manager", {
          reportsTo: "Robert Ssemakula",
        }),
        units: [
          {
            name: "Field Sales",
            lead: p("Brenda Atim", "Field Sales Lead"),
            people: [
              p("Joel Okello", "Sales Representative"),
              p("Patience Nabirye", "Sales Representative", contract),
            ],
          },
          {
            name: "Marketing",
            lead: p("Allan Tumusiime", "Marketing Officer"),
          },
        ],
      },
    ],
  },
  {
    name: "Gulu Branch",
    type: "BRANCH",
    country: "UG",
    city: "Gulu",
    units: [
      {
        name: "Distribution",
        lead: p("Grace Lamwaka", "Branch Manager, Gulu", {
          reportsTo: "Robert Ssemakula",
        }),
        people: [
          p("Denis Ocen", "Store Keeper"),
          p("Samuel Opio", "Loader", casual),
          p("Mary Akello", "Loader", casual),
        ],
      },
    ],
  },
  {
    name: "Dar es Salaam Head Office",
    type: "HEAD_OFFICE",
    country: "TZ",
    city: "Dar es Salaam",
    units: [
      {
        name: "Country Management",
        lead: p("Neema Mushi", "Country Manager, Tanzania", { reportsTo: COO }),
        people: [
          p("Emmanuel Massawe", "Finance Manager, Tanzania", { dotted: CFO }),
          p("Asha Mohamed", "HR Officer, Tanzania", { dotted: CHRO }),
        ],
      },
      {
        name: "Production",
        lead: p("Godfrey Mrema", "Plant Manager", { reportsTo: "Neema Mushi" }),
        units: [
          {
            name: "Processing",
            lead: p("Upendo Kessy", "Processing Supervisor"),
            people: [
              p("Baraka Lyimo", "Machine Operator"),
              p("Rashid Kombo", "Machine Operator", contract),
              p("Zuhura Ally", "Packer", casual),
              p("Frank Mollel", "Packer", casual),
            ],
          },
          {
            name: "Quality Assurance",
            lead: p("Anna Swai", "Quality Manager"),
            people: [p("Juma Hamad", "Laboratory Technician")],
          },
        ],
      },
    ],
  },
  {
    name: "Arusha Branch",
    type: "BRANCH",
    country: "TZ",
    city: "Arusha",
    units: [
      {
        name: "Sales",
        lead: p("Elibariki Laizer", "Branch Manager, Arusha", {
          reportsTo: "Neema Mushi",
        }),
        people: [
          p("Happiness Urio", "Sales Representative"),
          p("Daudi Sanare", "Delivery Driver", contract),
        ],
      },
    ],
  },
  {
    name: "Lagos Head Office",
    type: "HEAD_OFFICE",
    country: "NG",
    city: "Lagos",
    units: [
      {
        name: "Country Management",
        lead: p("Adebayo Ogunleye", "Country Manager, Nigeria", {
          reportsTo: COO,
        }),
        people: [
          p("Chioma Okafor", "Finance Manager, Nigeria", { dotted: CFO }),
          p("Funke Adeyemi", "HR Manager, Nigeria", { dotted: CHRO }),
        ],
      },
      {
        name: "Commercial",
        lead: p("Emeka Nwosu", "Commercial Manager", {
          reportsTo: "Adebayo Ogunleye",
        }),
        units: [
          {
            name: "Key Accounts",
            lead: p("Ngozi Eze", "Key Accounts Manager"),
            people: [p("Tunde Bakare", "Key Accounts Executive")],
          },
          {
            name: "Customer Service",
            lead: p("Blessing Etim", "Customer Service Lead"),
            people: [
              p("Yemi Alade-Cole", "Customer Service Agent", contract),
              p("Ifeanyi Obi", "Customer Service Agent", { status: "LEFT" }),
            ],
          },
        ],
      },
    ],
  },
  {
    name: "Kano Branch",
    type: "BRANCH",
    country: "NG",
    city: "Kano",
    units: [
      {
        name: "Distribution",
        lead: p("Musa Ibrahim", "Branch Manager, Kano", {
          reportsTo: "Adebayo Ogunleye",
        }),
        people: [
          p("Aisha Bello", "Store Keeper"),
          p("Sani Garba", "Loader", casual),
          p("Usman Lawal", "Loader", casual),
        ],
      },
    ],
  },
];

const day = (offset: number) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
};

function buildRows(organizationId: string) {
  const branches: Prisma.BranchCreateManyInput[] = [];
  const departments: Prisma.DepartmentCreateManyInput[] = [];
  const leads: { departmentId: string; employeeId: string }[] = [];
  const people: { person: Person; departmentId: string; manager?: string }[] =
    [];

  function addUnit(
    unit: Unit,
    branchId: string,
    parentId: string | null,
    above?: string
  ) {
    const departmentId = randomUUID();
    departments.push({
      id: departmentId,
      organizationId,
      branchId,
      parentId,
      name: unit.name,
    });
    people.push({ person: unit.lead, departmentId, manager: above });
    for (const person of unit.people ?? []) {
      people.push({ person, departmentId, manager: unit.lead.name });
    }
    for (const child of unit.units ?? []) {
      addUnit(child, branchId, departmentId, unit.lead.name);
    }
  }

  for (const { units, ...office } of OFFICES) {
    const id = randomUUID();
    branches.push({ id, organizationId, ...office });
    for (const unit of units) addUnit(unit, id, null);
  }

  const ids = new Map(people.map(({ person }) => [person.name, randomUUID()]));
  if (ids.size !== people.length) throw new Error("Demo names must be unique.");
  const idOf = (name?: string) => {
    if (!name) return null;
    const id = ids.get(name);
    if (!id) throw new Error(`No demo employee is called ${name}.`);
    return id;
  };

  const employees = people.map(({ person, departmentId, manager }, index) => {
    const type = person.type ?? "PERMANENT";
    // Spread out, but the same on every run.
    const spread = (index * 137) % 1400;
    const started = { PERMANENT: 200 + spread, CONTRACT: 60 + (spread % 200), CASUAL: 5 + (spread % 20) };
    let endDate: Date | null = null;
    if (person.status === "LEFT") endDate = day(-30);
    else if (type === "CONTRACT") endDate = day(90 + (spread % 270));

    return {
      id: idOf(person.name)!,
      organizationId,
      departmentId,
      managerId: idOf(person.reportsTo ?? manager),
      dottedManagerId: idOf(person.dotted),
      employeeNumber: `EMP-${String(index + 1).padStart(4, "0")}`,
      fullName: person.name,
      email:
        type === "CASUAL"
          ? null
          : `${person.name.toLowerCase().replace(/ /g, ".")}@${DOMAIN}`,
      jobTitle: person.title,
      type,
      status: person.status ?? "ACTIVE",
      startDate: day(-started[type]),
      endDate,
    } satisfies Prisma.EmployeeCreateManyInput;
  });

  function collectLeads(units: Unit[]) {
    for (const unit of units) {
      const lead = employees.find((item) => item.fullName === unit.lead.name)!;
      leads.push({ departmentId: lead.departmentId, employeeId: lead.id });
      collectLeads(unit.units ?? []);
    }
  }
  for (const office of OFFICES) collectLeads(office.units);

  return { branches, departments, employees, leads };
}

const prisma = new PrismaClient({
  datasources: {
    db: { url: process.env.DIRECT_URL || process.env.DATABASE_URL },
  },
});

async function main() {
  const existing = await prisma.organization.findUnique({
    where: { slug: SLUG },
  });
  if (existing) {
    console.log("The demo organization is already there. Nothing changed.");
    return;
  }

  const organizationId = randomUUID();
  const { branches, departments, employees, leads } = buildRows(organizationId);

  await prisma.$transaction(
    async (tx) => {
      await tx.organization.create({
        data: {
          id: organizationId,
          name: "Savanna Foods Group (Demo)",
          slug: SLUG,
          companyType: "HOLDING",
          structure: "MULTI_COUNTRY",
          industry: "Manufacturing",
          size: "MEDIUM",
          country: "KE",
          countries: ["KE", "UG", "TZ", "NG"],
          timezone: "Africa/Nairobi",
          domains: { create: { domain: DOMAIN } },
        },
      });
      await tx.branch.createMany({ data: branches });
      await tx.department.createMany({ data: departments });
      await tx.employee.createMany({ data: employees });
      for (const { departmentId, employeeId } of leads) {
        await tx.department.update({
          where: { id: departmentId },
          data: { leadId: employeeId },
        });
      }
    },
    { timeout: 60_000 }
  );

  console.log(
    `Created Savanna Foods Group (Demo): ${branches.length} branches, ${departments.length} departments, ${employees.length} employees.`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
