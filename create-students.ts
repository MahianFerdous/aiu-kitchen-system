import { PrismaClient } from '@prisma/client';
import { createPool } from 'mariadb';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import bcrypt from 'bcryptjs';

async function createStudents() {
  const pool = createPool({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
    database: 'aiu_kitchen_system',
    connectionLimit: 5,
  });

  const adapter = new PrismaMariaDb(pool);
  const prisma = new PrismaClient({ adapter });

  const password = await bcrypt.hash('student123', 12);

  try {
    // Create male student
    await prisma.student.create({
      data: {
        student_id: 'MALE001',
        student_name: 'Ahmad Test',
        student_email: 'ahmad@aiu.edu.my',
        student_phone: '+60123456789',
        student_type: 'UNDERGRADUATE',
        gender: 'MALE',
        password_hash: password,
        undergraduate: {
          create: {
            student_year: 2,
            student_major: 'Computer Science'
          }
        }
      }
    });
    console.log('✅ Created male student: ahmad@aiu.edu.my');

    // Create female student
    await prisma.student.create({
      data: {
        student_id: 'FEMALE001',
        student_name: 'Siti Test',
        student_email: 'siti@aiu.edu.my',
        student_phone: '+60198765432',
        student_type: 'UNDERGRADUATE',
        gender: 'FEMALE',
        password_hash: password,
        undergraduate: {
          create: {
            student_year: 1,
            student_major: 'Information Technology'
          }
        }
      }
    });
    console.log('✅ Created female student: siti@aiu.edu.my');

    console.log('\n🎉 New students created successfully!');
  } catch (error: any) {
    if (error.code === 'P2002') {
      console.log('⚠️ Students already exist');
    } else {
      throw error;
    }
  }

  await prisma.$disconnect();
  await pool.end();
}

createStudents().catch(console.error);
