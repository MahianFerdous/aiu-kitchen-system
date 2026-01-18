import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";

const adapter = new PrismaMariaDb({
  host: "127.0.0.1",
  port: 3306,
  user: "root",
  password: "",
  database: "aiu_kitchen_system",
  connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

// Malaysian names data
const maleNames = [
  "Ahmad bin Ali", "Muhammad Razak", "Haziq bin Hassan", "Aiman bin Ibrahim",
  "Farhan bin Yusof", "Irfan bin Kamal", "Hafiz bin Rahman", "Syafiq bin Omar",
  "Danial bin Ismail", "Arif bin Aziz", "Zikri bin Zainal", "Fikri bin Fauzi",
  "Hakim bin Halim", "Imran bin Ishak", "Jazlan bin Jamal", "Kamil bin Kassim",
  "Luqman bin Latif", "Mikhail bin Mazlan", "Nazri bin Nizam", "Qayyum bin Qasim",
  "Ridzuan bin Rosli", "Shahir bin Shamsul", "Taufiq bin Tahir", "Umar bin Uthman",
  "Wafi bin Wahid", "Yazid bin Yaakob", "Zulkifli bin Zamri", "Amsyar bin Anuar",
  "Bazli bin Bakar", "Danish bin Daud"
];

const femaleNames = [
  "Fatimah binti Hassan", "Aisyah binti Rahman", "Nurul Ain binti Ahmad",
  "Siti Aminah binti Yusof", "Nur Hidayah binti Ismail", "Amirah binti Aziz",
  "Syafiqah binti Omar", "Hanis binti Halim", "Izzah binti Ibrahim",
  "Jannah binti Jamal", "Khadijah binti Kassim", "Laila binti Latif",
  "Maisarah binti Mazlan", "Nadia binti Nizam", "Aina binti Anuar",
  "Puteri binti Pahang", "Qistina binti Qasim", "Raihana binti Rosli",
  "Safiya binti Shamsul", "Tengku Alya binti Tahir", "Umairah binti Uthman",
  "Wardina binti Wahid", "Yasmin binti Yaakob", "Zahra binti Zamri",
  "Balqis binti Bakar", "Dahlia binti Daud", "Elena binti Emran",
  "Farah binti Firdaus", "Hana binti Hamid", "Ilyana binti Iskandar"
];

const majors = [
  "Computer Science", "Business Administration", "Accounting", "Engineering",
  "Medicine", "Pharmacy", "Law", "Psychology", "Architecture", "Economics",
  "Finance", "Marketing", "Human Resources", "Information Technology",
  "Biotechnology", "Mathematics", "Physics", "Chemistry", "Biology", "English"
];

// Helper functions
function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function randomTime(): string {
  const hours = Math.floor(Math.random() * 24).toString().padStart(2, "0");
  const minutes = Math.floor(Math.random() * 60).toString().padStart(2, "0");
  const seconds = Math.floor(Math.random() * 60).toString().padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

async function main() {
  console.log("🌱 Starting comprehensive database seeding...\n");

  // Clear existing data (in reverse order of dependencies)
  console.log("🗑️  Clearing existing data...");
  await prisma.systemLog.deleteMany();
  await prisma.paymentValidation.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.fridgeMember.deleteMany();
  await prisma.fridgeGroup.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.report.deleteMany();
  await prisma.foundation.deleteMany();
  await prisma.undergraduate.deleteMany();
  await prisma.master.deleteMany();
  await prisma.student.deleteMany();
  await prisma.fridge.deleteMany();
  await prisma.admin.deleteMany();
  await prisma.membershipType.deleteMany();
  await prisma.paymentMethod.deleteMany();
  await prisma.systemConfig.deleteMany();
  console.log("✅ Existing data cleared\n");

  // ==================== MEMBERSHIP TYPES ====================
  console.log("📋 Creating membership type...");
  const monthlyType = await prisma.membershipType.create({
    data: {
      type_name: "Monthly",
      type_duration: 30,
      type_fee: 10.0,
      description: "Kitchen access for 30 days - RM10/month",
    },
  });
  console.log("✅ Created membership type (Monthly - RM10)\n");

  // ==================== PAYMENT METHODS ====================
  console.log("💳 Creating payment methods...");
  const tngMethod = await prisma.paymentMethod.create({
    data: {
      method_name: "Touch n Go",
      method_description: "Touch n Go eWallet payment",
      method_status: "ACTIVE",
    },
  });
  console.log("✅ Created payment method\n");

  // ==================== ADMIN USERS ====================
  console.log("👨‍💼 Creating admin users...");
  const adminPassword = await bcrypt.hash("Admin@123", 12);

  const admin1 = await prisma.admin.create({
    data: {
      admin_name: "System Administrator",
      admin_email: "admin@aiu.edu.my",
      admin_role: "Super Admin",
      password_hash: adminPassword,
    },
  });

  const admin2 = await prisma.admin.create({
    data: {
      admin_name: "Finance Admin",
      admin_email: "finance@aiu.edu.my",
      admin_role: "Finance",
      password_hash: adminPassword,
    },
  });

  const admin3 = await prisma.admin.create({
    data: {
      admin_name: "Male MPH Manager",
      admin_email: "male.mph@aiu.edu.my",
      admin_role: "MPH Manager",
      password_hash: adminPassword,
    },
  });

  const admin4 = await prisma.admin.create({
    data: {
      admin_name: "Female MPH Manager",
      admin_email: "female.mph@aiu.edu.my",
      admin_role: "MPH Manager",
      password_hash: adminPassword,
    },
  });
  console.log("✅ Created 4 admin users\n");

  // ==================== FRIDGES ====================
  console.log("🧊 Creating fridges...");
  const maleFridges = [];
  for (let i = 1; i <= 20; i++) {
    const fridge = await prisma.fridge.create({
      data: {
        fridge_number: `F-M${i.toString().padStart(2, "0")}`,
        fridge_location: `Male MPH - Row ${Math.ceil(i / 5)}`,
        fridge_capacity: 4,
        fridge_status: i === 18 ? "MAINTENANCE" : i === 19 ? "MAINTENANCE" : "AVAILABLE",
        gender: "MALE",
      },
    });
    maleFridges.push(fridge);
  }

  const femaleFridges = [];
  for (let i = 1; i <= 20; i++) {
    const fridge = await prisma.fridge.create({
      data: {
        fridge_number: `F-F${i.toString().padStart(2, "0")}`,
        fridge_location: `Female MPH - Row ${Math.ceil(i / 5)}`,
        fridge_capacity: 4,
        fridge_status: i === 15 ? "MAINTENANCE" : "AVAILABLE",
        gender: "FEMALE",
      },
    });
    femaleFridges.push(fridge);
  }
  console.log("✅ Created 40 fridges (20 male, 20 female)\n");

  // ==================== STUDENTS ====================
  console.log("👨‍🎓 Creating students...");
  const studentPassword = await bcrypt.hash("user", 12);
  const maleStudents: { student_id: string; student_name: string; student_email: string }[] = [];
  const femaleStudents: { student_id: string; student_name: string; student_email: string }[] = [];

  // Create 30 male students
  for (let i = 0; i < 30; i++) {
    const studentId = `M${(10000 + i).toString()}`;
    const name = maleNames[i];
    const email = name.toLowerCase().replace(/\s+/g, ".").replace(/bin\./g, "").replace(/\./g, "") + "@student.aiu.edu.my";
    const studentType = i < 5 ? "FOUNDATION" : i < 25 ? "UNDERGRADUATE" : "MASTER";
    const status = i < 28 ? "ACTIVE" : i === 28 ? "INACTIVE" : "SUSPENDED";

    const student = await prisma.student.create({
      data: {
        student_id: studentId,
        student_name: name,
        student_email: email,
        student_phone: `+601${Math.floor(10000000 + Math.random() * 90000000)}`,
        student_type: studentType,
        gender: "MALE",
        student_status: status,
        password_hash: studentPassword,
        ...(studentType === "FOUNDATION" && {
          foundation: {
            create: {
              program_name: "Foundation in " + majors[Math.floor(Math.random() * majors.length)],
              intake_semester: "2024/2025-1",
            },
          },
        }),
        ...(studentType === "UNDERGRADUATE" && {
          undergraduate: {
            create: {
              student_year: Math.floor(Math.random() * 4) + 1,
              student_major: majors[Math.floor(Math.random() * majors.length)],
            },
          },
        }),
        ...(studentType === "MASTER" && {
          master: {
            create: {
              student_year: Math.floor(Math.random() * 2) + 1,
              student_major: "Master of " + majors[Math.floor(Math.random() * majors.length)],
            },
          },
        }),
      },
    });
    maleStudents.push(student);
  }

  // Create 30 female students
  for (let i = 0; i < 30; i++) {
    const studentId = `F${(10000 + i).toString()}`;
    const name = femaleNames[i];
    const email = name.toLowerCase().replace(/\s+/g, ".").replace(/binti\./g, "").replace(/\./g, "") + "@student.aiu.edu.my";
    const studentType = i < 5 ? "FOUNDATION" : i < 25 ? "UNDERGRADUATE" : "MASTER";
    const status = i < 27 ? "ACTIVE" : i === 27 ? "INACTIVE" : i === 28 ? "INACTIVE" : "SUSPENDED";

    const student = await prisma.student.create({
      data: {
        student_id: studentId,
        student_name: name,
        student_email: email,
        student_phone: `+601${Math.floor(10000000 + Math.random() * 90000000)}`,
        student_type: studentType,
        gender: "FEMALE",
        student_status: status,
        password_hash: studentPassword,
        ...(studentType === "FOUNDATION" && {
          foundation: {
            create: {
              program_name: "Foundation in " + majors[Math.floor(Math.random() * majors.length)],
              intake_semester: "2024/2025-1",
            },
          },
        }),
        ...(studentType === "UNDERGRADUATE" && {
          undergraduate: {
            create: {
              student_year: Math.floor(Math.random() * 4) + 1,
              student_major: majors[Math.floor(Math.random() * majors.length)],
            },
          },
        }),
        ...(studentType === "MASTER" && {
          master: {
            create: {
              student_year: Math.floor(Math.random() * 2) + 1,
              student_major: "Master of " + majors[Math.floor(Math.random() * majors.length)],
            },
          },
        }),
      },
    });
    femaleStudents.push(student);
  }

  // Create demo students with known credentials
  const demoMaleStudent = await prisma.student.create({
    data: {
      student_id: "A12345",
      student_name: "Ahmad Demo Student",
      student_email: "ahmad@student.aiu.edu.my",
      student_phone: "+60123456789",
      student_type: "UNDERGRADUATE",
      gender: "MALE",
      student_status: "ACTIVE",
      password_hash: studentPassword,
      undergraduate: {
        create: {
          student_year: 2,
          student_major: "Computer Science",
        },
      },
    },
  });
  maleStudents.push(demoMaleStudent);

  const demoFemaleStudent = await prisma.student.create({
    data: {
      student_id: "A12346",
      student_name: "Fatimah Demo Student",
      student_email: "fatimah@student.aiu.edu.my",
      student_phone: "+60198765432",
      student_type: "UNDERGRADUATE",
      gender: "FEMALE",
      student_status: "ACTIVE",
      password_hash: studentPassword,
      undergraduate: {
        create: {
          student_year: 3,
          student_major: "Business Administration",
        },
      },
    },
  });
  femaleStudents.push(demoFemaleStudent);

  console.log("✅ Created 62 students (31 male, 31 female)\n");

  // ==================== MEMBERSHIPS & PAYMENTS ====================
  console.log("🎫 Creating memberships and payments...");
  let membershipCount = 0;
  let paymentCount = 0;

  // Helper to create membership with payment
  async function createMembershipWithPayment(
    student: { student_id: string; student_name: string },
    membershipType: { membership_type_id: string; type_fee: number; type_duration: number; type_name: string },
    status: "PENDING" | "ACTIVE" | "EXPIRED",
    paymentStatus: "PENDING" | "APPROVED" | "REJECTED",
    daysAgo: number = 0
  ) {
    const startDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    const endDate = new Date(startDate.getTime() + membershipType.type_duration * 24 * 60 * 60 * 1000);

    const membership = await prisma.membership.create({
      data: {
        student_id: student.student_id,
        membership_type_id: membershipType.membership_type_id,
        membership_fee: membershipType.type_fee,
        membership_duration: membershipType.type_duration,
        membership_status: status,
        start_date: status === "PENDING" ? null : startDate,
        end_date: status === "PENDING" ? null : endDate,
      },
    });
    membershipCount++;

    const payment = await prisma.payment.create({
      data: {
        payment_reference: `PAY-${nanoid(10).toUpperCase()}`,
        payment_amount: membershipType.type_fee,
        payment_status: paymentStatus,
        tng_account_name: student.student_name.toUpperCase().split(" ")[0] + " " + student.student_name.toUpperCase().split(" ").slice(-1)[0],
        tng_payment_time: randomTime(),
        student_id: student.student_id,
        membership_id: membership.membership_id,
        payment_method_id: tngMethod.payment_method_id,
        created_at: new Date(Date.now() - (daysAgo + Math.floor(Math.random() * 3)) * 24 * 60 * 60 * 1000),
      },
    });
    paymentCount++;

    // Create validation for approved/rejected payments
    if (paymentStatus === "APPROVED" || paymentStatus === "REJECTED") {
      await prisma.paymentValidation.create({
        data: {
          payment_id: payment.payment_id,
          admin_id: admin1.admin_id,
          validation_status: paymentStatus,
          validation_date: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
          validation_remarks: paymentStatus === "REJECTED" ? "Payment details do not match TNG records" : null,
        },
      });
    }

    return { membership, payment };
  }

  // MALE STUDENTS - Memberships
  // Active memberships (15 students)
  for (let i = 0; i < 15; i++) {
    const type = i % 3 === 0 ? monthlyType : monthlyType;
    await createMembershipWithPayment(maleStudents[i], type, "ACTIVE", "APPROVED", Math.floor(Math.random() * 20));
  }

  // Pending memberships (5 students) - these show up in requests
  for (let i = 15; i < 20; i++) {
    const type = i % 2 === 0 ? monthlyType : monthlyType;
    await createMembershipWithPayment(maleStudents[i], type, "PENDING", "PENDING", Math.floor(Math.random() * 3));
  }

  // Expired memberships (5 students)
  for (let i = 20; i < 25; i++) {
    await createMembershipWithPayment(maleStudents[i], monthlyType, "EXPIRED", "APPROVED", 40 + Math.floor(Math.random() * 20));
  }

  // Rejected payments (3 students)
  for (let i = 25; i < 28; i++) {
    await createMembershipWithPayment(maleStudents[i], monthlyType, "PENDING", "REJECTED", Math.floor(Math.random() * 10));
  }

  // FEMALE STUDENTS - Memberships
  // Active memberships (12 students)
  for (let i = 0; i < 12; i++) {
    const type = i % 4 === 0 ? monthlyType : monthlyType;
    await createMembershipWithPayment(femaleStudents[i], type, "ACTIVE", "APPROVED", Math.floor(Math.random() * 20));
  }

  // Pending memberships (6 students) - these show up in requests
  for (let i = 12; i < 18; i++) {
    const type = i % 2 === 0 ? monthlyType : monthlyType;
    await createMembershipWithPayment(femaleStudents[i], type, "PENDING", "PENDING", Math.floor(Math.random() * 3));
  }

  // Expired memberships (6 students)
  for (let i = 18; i < 24; i++) {
    await createMembershipWithPayment(femaleStudents[i], monthlyType, "EXPIRED", "APPROVED", 35 + Math.floor(Math.random() * 25));
  }

  // Rejected payments (2 students)
  for (let i = 24; i < 26; i++) {
    await createMembershipWithPayment(femaleStudents[i], monthlyType, "PENDING", "REJECTED", Math.floor(Math.random() * 10));
  }

  // Demo student memberships
  await createMembershipWithPayment(demoMaleStudent, monthlyType, "ACTIVE", "APPROVED", 5);
  // Fatimah's membership expires in 5 days (within renewal window)
  await createMembershipWithPayment(demoFemaleStudent, monthlyType, "ACTIVE", "APPROVED", 25);

  console.log(`✅ Created ${membershipCount} memberships and ${paymentCount} payments\n`);

  // ==================== FRIDGE GROUPS & MEMBERS ====================
  console.log("🧊 Creating fridge groups and members...");
  let fridgeGroupCount = 0;
  let fridgeMemberCount = 0;

  // Male fridge assignments (for active members)
  const activeMaleStudents = maleStudents.slice(0, 15);
  for (let f = 0; f < 10; f++) {
    const fridge = maleFridges[f];
    const groupNum = `G-M${(f + 1).toString().padStart(2, "0")}-001`;

    // Create group
    const group = await prisma.fridgeGroup.create({
      data: {
        group_number: groupNum,
        group_name: `Male Group ${f + 1}`,
        group_max_member: 4,
        fridge_id: fridge.fridge_id,
      },
    });
    fridgeGroupCount++;

    // Assign 1-3 students per fridge
    const membersInGroup = Math.min(Math.floor(Math.random() * 3) + 1, activeMaleStudents.length - f * 2);
    for (let m = 0; m < membersInGroup && (f * 2 + m) < activeMaleStudents.length; m++) {
      const studentIndex = f + m * 5;
      if (studentIndex < activeMaleStudents.length) {
        await prisma.fridgeMember.create({
          data: {
            student_id: activeMaleStudents[studentIndex].student_id,
            group_id: group.group_id,
            is_leader: m === 0,
            slots_taken: Math.floor(Math.random() * 2) + 1,
            member_access_status: "ACTIVE",
          },
        });
        fridgeMemberCount++;
      }
    }
  }

  // Female fridge assignments (for active members)
  const activeFemaleStudents = femaleStudents.slice(0, 12);
  for (let f = 0; f < 8; f++) {
    const fridge = femaleFridges[f];
    const groupNum = `G-F${(f + 1).toString().padStart(2, "0")}-001`;

    // Create group
    const group = await prisma.fridgeGroup.create({
      data: {
        group_number: groupNum,
        group_name: `Female Group ${f + 1}`,
        group_max_member: 4,
        fridge_id: fridge.fridge_id,
      },
    });
    fridgeGroupCount++;

    // Assign 1-3 students per fridge
    const membersInGroup = Math.min(Math.floor(Math.random() * 3) + 1, activeFemaleStudents.length - f * 2);
    for (let m = 0; m < membersInGroup && (f + m * 4) < activeFemaleStudents.length; m++) {
      const studentIndex = f + m * 4;
      if (studentIndex < activeFemaleStudents.length) {
        await prisma.fridgeMember.create({
          data: {
            student_id: activeFemaleStudents[studentIndex].student_id,
            group_id: group.group_id,
            is_leader: m === 0,
            slots_taken: Math.floor(Math.random() * 2) + 1,
            member_access_status: "ACTIVE",
          },
        });
        fridgeMemberCount++;
      }
    }
  }

  // Demo student fridge assignments
  const demoMaleGroup = await prisma.fridgeGroup.create({
    data: {
      group_number: "G-M01-DEMO",
      group_name: "Ahmad's Demo Group",
      group_max_member: 4,
      fridge_id: maleFridges[0].fridge_id,
    },
  });
  await prisma.fridgeMember.create({
    data: {
      student_id: demoMaleStudent.student_id,
      group_id: demoMaleGroup.group_id,
      is_leader: true,
      slots_taken: 2,
      member_access_status: "ACTIVE",
    },
  });
  fridgeGroupCount++;
  fridgeMemberCount++;

  const demoFemaleGroup = await prisma.fridgeGroup.create({
    data: {
      group_number: "G-F01-DEMO",
      group_name: "Fatimah's Demo Group",
      group_max_member: 4,
      fridge_id: femaleFridges[0].fridge_id,
    },
  });
  await prisma.fridgeMember.create({
    data: {
      student_id: demoFemaleStudent.student_id,
      group_id: demoFemaleGroup.group_id,
      is_leader: true,
      slots_taken: 1,
      member_access_status: "ACTIVE",
    },
  });
  fridgeGroupCount++;
  fridgeMemberCount++;

  console.log(`✅ Created ${fridgeGroupCount} fridge groups and ${fridgeMemberCount} fridge members\n`);

  // ==================== ANNOUNCEMENTS ====================
  console.log("📢 Creating announcements...");
  const announcements = [
    {
      title: "Kitchen Maintenance Notice",
      body: "The kitchen will undergo scheduled maintenance this Saturday from 8 AM to 12 PM. Please plan your cooking accordingly. All fridges will remain accessible during this time.",
      type: "MAINTENANCE",
      gender: null,
      active: true,
      daysFromNow: 3,
    },
    {
      title: "New Payment Guidelines",
      body: "Please ensure you enter the exact payment amount when making TNG transfers. Include your Student ID in the payment reference for faster verification. Incorrect payments may be rejected.",
      type: "GENERAL",
      gender: null,
      active: true,
      daysFromNow: 0,
    },
    {
      title: "Fridge Cleaning Schedule - Male MPH",
      body: "All fridges in Male MPH will be cleaned on the last Saturday of each month. Please remove all perishable items before 6 PM on Friday. Unclaimed items will be disposed of.",
      type: "GENERAL",
      gender: "MALE" as const,
      active: true,
      daysFromNow: 5,
    },
    {
      title: "Fridge Cleaning Schedule - Female MPH",
      body: "All fridges in Female MPH will be cleaned on the last Saturday of each month. Please remove all perishable items before 6 PM on Friday. Unclaimed items will be disposed of.",
      type: "GENERAL",
      gender: "FEMALE" as const,
      active: true,
      daysFromNow: 5,
    },
    {
      title: "Semester Break Notice",
      body: "During the semester break (15 Dec - 15 Jan), kitchen access hours will be reduced to 8 AM - 8 PM. Please plan accordingly.",
      type: "GENERAL",
      gender: null,
      active: true,
      daysFromNow: 10,
    },
    {
      title: "URGENT: Gas Leak Repair",
      body: "Due to a gas leak detected in Kitchen Zone B, cooking stations 5-8 are temporarily closed. Repairs are expected to be completed by tomorrow evening. We apologize for the inconvenience.",
      type: "URGENT",
      gender: null,
      active: false,
      daysFromNow: -5,
    },
    {
      title: "Membership Renewal Reminder",
      body: "Your membership is expiring soon! Please renew your membership before the expiry date to avoid service interruption. Early renewal is recommended to ensure continuous kitchen access.",
      type: "GENERAL",
      gender: null,
      active: true,
      daysFromNow: 0,
    },
    {
      title: "New Semester Registration Open",
      body: "Semester membership registration for 2025/2026 Semester 1 is now open! Get RM20 discount when you register before 1st January 2026. Visit the membership page to register.",
      type: "GENERAL",
      gender: null,
      active: true,
      daysFromNow: 30,
    },
  ];

  for (const ann of announcements) {
    await prisma.announcement.create({
      data: {
        announcement_title: ann.title,
        announcement_body: ann.body,
        announcement_type: ann.type,
        target_gender: ann.gender,
        start_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        end_date: new Date(Date.now() + ann.daysFromNow * 24 * 60 * 60 * 1000),
        is_active: ann.active,
        admin_id: admin1.admin_id,
      },
    });
  }
  console.log(`✅ Created ${announcements.length} announcements\n`);

  // ==================== SYSTEM LOGS ====================
  console.log("📝 Creating system logs...");
  const logActions = [
    "Payment approved for student M10001",
    "Payment approved for student F10002",
    "Payment rejected for student M10025 - Invalid payment details",
    "New membership created for student M10005",
    "Fridge F-M18 set to maintenance mode",
    "Fridge F-M19 set to maintenance mode",
    "Fridge F-F15 set to maintenance mode",
    "Announcement created: Kitchen Maintenance Notice",
    "Announcement created: New Payment Guidelines",
    "System backup completed successfully",
    "Payment approved for student M10008",
    "New student registered: M10030",
    "Membership renewed for student F10003",
    "Payment approved for student F10007",
    "Fridge assignment updated for student M10012",
  ];

  for (let i = 0; i < logActions.length; i++) {
    await prisma.systemLog.create({
      data: {
        admin_id: i % 2 === 0 ? admin1.admin_id : admin2.admin_id,
        log_action: logActions[i],
        log_timestamp: new Date(Date.now() - i * 3 * 60 * 60 * 1000),
        log_details: JSON.stringify({ action: logActions[i], timestamp: new Date().toISOString() }),
        log_ip: `192.168.1.${100 + i}`,
      },
    });
  }
  console.log(`✅ Created ${logActions.length} system logs\n`);

  // ==================== SYSTEM CONFIGS ====================
  console.log("⚙️  Creating system configs...");
  const configs = [
    { key: "grace_period_days", value: "5" },
    { key: "renewal_warning_days", value: "7" },
    { key: "tng_account_name", value: "STUDENT AFFAIRS AIU" },
    { key: "max_slots_per_fridge", value: "4" },
    { key: "max_fridges_per_student", value: "1" },
    { key: "kitchen_only_fee", value: "10.00" },
    { key: "fridge_slot_fee", value: "10.00" },
    { key: "semester_fee", value: "100.00" },
    { key: "max_students_per_cooking_slot", value: "20" },
    { key: "system_email", value: "kitchen@aiu.edu.my" },
  ];

  for (const config of configs) {
    await prisma.systemConfig.create({
      data: {
        config_key: config.key,
        config_value: config.value,
      },
    });
  }
  console.log(`✅ Created ${configs.length} system configs\n`);

  // ==================== SUMMARY ====================
  console.log("═══════════════════════════════════════════════════════");
  console.log("🎉 Database seeding completed successfully!");
  console.log("═══════════════════════════════════════════════════════");
  console.log("\n📊 Summary:");
  console.log(`   • Membership Types: 1 (Monthly - RM10)`);
  console.log(`   • Admin Users: 4`);
  console.log(`   • Students: 62 (31 male, 31 female)`);
  console.log(`   • Fridges: 40 (20 male, 20 female)`);
  console.log(`   • Memberships: ${membershipCount}`);
  console.log(`   • Payments: ${paymentCount}`);
  console.log(`   • Fridge Groups: ${fridgeGroupCount}`);
  console.log(`   • Fridge Members: ${fridgeMemberCount}`);
  console.log(`   • Announcements: ${announcements.length}`);
  console.log(`   • System Logs: ${logActions.length}`);
  console.log(`   • System Configs: ${configs.length}`);
  console.log("\n🔐 Demo Credentials:");
  console.log("   Admin:           admin@aiu.edu.my / Admin@123");
  console.log("   Student (Male):  ahmad@student.aiu.edu.my / user");
  console.log("   Student (Female): fatimah@student.aiu.edu.my / user");
  console.log("\n📋 Pending Requests:");
  console.log("   Male MPH:   5 pending payment approvals");
  console.log("   Female MPH: 6 pending payment approvals");
  console.log("═══════════════════════════════════════════════════════\n");
}

main()
  .catch((e) => {
    console.error("❌ Error during seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
