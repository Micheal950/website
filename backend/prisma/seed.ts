import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Clean existing records
  await prisma.lessonProgress.deleteMany();
  await prisma.studentCourse.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.course.deleteMany();
  await prisma.user.deleteMany();
  await prisma.announcement.deleteMany();

  // Hash shared passwords
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  // 2. Create Users
  const adminUser = await prisma.user.create({
    data: {
      fullName: 'System Administrator',
      email: 'admin@lms.com',
      username: 'admin',
      passwordHash,
      phone: '123-456-7890',
      role: 'ADMIN',
      profilePicture: null
    }
  });

  const studentAlice = await prisma.user.create({
    data: {
      fullName: 'Alice Johnson',
      email: 'alice@student.com',
      username: 'alice',
      passwordHash,
      phone: '555-0100',
      role: 'STUDENT',
      profilePicture: null
    }
  });

  const studentBob = await prisma.user.create({
    data: {
      fullName: 'Bob Smith',
      email: 'bob@student.com',
      username: 'bob',
      passwordHash,
      phone: '555-0200',
      role: 'STUDENT',
      profilePicture: null
    }
  });

  console.log('Created Users:', {
    admin: adminUser.username,
    alice: studentAlice.username,
    bob: studentBob.username
  });

  // 3. Create Courses
  const courseWebDev = await prisma.course.create({
    data: {
      title: 'Full-Stack Web Development with React',
      description: 'Master frontend and backend web development using React, Node.js, Express, and databases.',
      image: null
    }
  });

  const courseUIUX = await prisma.course.create({
    data: {
      title: 'Intro to UI/UX Design Fundamentals',
      description: 'Learn modern UI design frameworks, typography, wireframing, and Figma prototyping workflows.',
      image: null
    }
  });

  console.log('Created Courses:', {
    webDev: courseWebDev.title,
    uiux: courseUIUX.title
  });

  // 4. Create Lessons for Web Development
  const lesson1 = await prisma.lesson.create({
    data: {
      courseId: courseWebDev.id,
      title: 'Introduction to HTML5 & Semantic Elements',
      description: 'Understand the basic structure of HTML, semantic tags, accessibility, and modern structural SEO best practices.',
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4', // Open source sample video
      pdfUrl: null,
      lessonOrder: 1
    }
  });

  const lesson2 = await prisma.lesson.create({
    data: {
      courseId: courseWebDev.id,
      title: 'Mastering CSS Grid and Flexbox Layouts',
      description: 'A deep-dive tutorial into CSS alignments, flex items, grid items, responsive grids, and clean media queries.',
      videoUrl: 'https://www.w3schools.com/html/movie.mp4', // Another sample video
      pdfUrl: null,
      lessonOrder: 2
    }
  });

  const lesson3 = await prisma.lesson.create({
    data: {
      courseId: courseWebDev.id,
      title: 'Introduction to TypeScript & Interfaces',
      description: 'Learn typing variables, defining custom schemas, objects interfaces, and compiling configurations.',
      videoUrl: null,
      pdfUrl: null,
      lessonOrder: 3
    }
  });

  // Lessons for UI/UX
  const lessonUI1 = await prisma.lesson.create({
    data: {
      courseId: courseUIUX.id,
      title: 'Visual Hierarchy & Typography Rules',
      description: 'Understand sizing ratios, visual flows, grid systems, line height selections, and font weights pairing rules.',
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
      pdfUrl: null,
      lessonOrder: 1
    }
  });

  console.log('Created Lessons');

  // 5. Assign Courses to Students
  // Alice gets Full-Stack Web Development
  await prisma.studentCourse.create({
    data: {
      studentId: studentAlice.id,
      courseId: courseWebDev.id
    }
  });

  // Bob gets Web Development and UIUX
  await prisma.studentCourse.create({
    data: {
      studentId: studentBob.id,
      courseId: courseWebDev.id
    }
  });
  await prisma.studentCourse.create({
    data: {
      studentId: studentBob.id,
      courseId: courseUIUX.id
    }
  });

  console.log('Assigned courses to students');

  // 6. Create Progress Logs
  // Alice completed lesson 1
  await prisma.lessonProgress.create({
    data: {
      studentId: studentAlice.id,
      lessonId: lesson1.id,
      completed: true,
      watchedAt: new Date()
    }
  });

  // 7. Create Announcements
  await prisma.announcement.create({
    data: {
      title: 'LMS Platform Maintenance Notice',
      content: 'The platform will undergo scheduled hardware and software maintenance this Saturday, July 18th, between 02:00 and 04:00 AM UTC. Some services might be slow or temporarily offline.'
    }
  });

  await prisma.announcement.create({
    data: {
      title: 'Welcome to the Student LMS!',
      content: 'Welcome to our online learning management platform. Explore assigned courses in your dashboard, download PDFs, watch lessons, and track your completions. For support, reach out to the Admin team.'
    }
  });

  console.log('Created Announcements');
  console.log('Database Seeding Completed Successfully.');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
