require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Library = require('./models/Library');
const User = require('./models/User');
const Member = require('./models/Member');
const Book = require('./models/Book');
const Loan = require('./models/Loan');

const seedData = async () => {
  try {
    await connectDB();

    console.log('Clearing existing collections...');
    await Promise.all([
      Loan.deleteMany({}),
      Book.deleteMany({}),
      Member.deleteMany({}),
      User.deleteMany({}),
      Library.deleteMany({}),
    ]);

    // 1. Create Libraries
    const krmLibrary = await Library.create({
      name: 'K.R. Mangalam Central Library',
      code: 'KRMU-2026',
      city: 'Gurugram, Haryana',
      address: 'Sohna Road, Gurugram, Haryana 122103',
      phone: '+91 98110 12345',
      email: 'librarian@krmu.edu.in',
      description: 'Main university academic library for Engineering, DBMS, AI, and Management resources.',
      finePerDay: 5,
      maxBooksPerMember: 5,
      loanDurationDays: 14,
    });

    const cityLibrary = await Library.create({
      name: 'Delhi NCR Tech & Knowledge Hub',
      code: 'NCRH-2026',
      city: 'New Delhi',
      address: 'Connaught Place, New Delhi 110001',
      phone: '+91 98110 54321',
      email: 'admin@ncrtechlibrary.in',
      description: 'Public technology, software engineering, and competitive exam library.',
      finePerDay: 10,
      maxBooksPerMember: 4,
      loanDurationDays: 10,
    });

    // 2. Create Librarians (Staff)
    const krmStaff = await User.create({
      name: 'Dr. Rajesh Sharma',
      email: 'librarian@krmu.edu.in',
      password: 'password123',
      phone: '9811012345',
      role: 'staff',
      library: krmLibrary._id,
    });
    krmLibrary.owner = krmStaff._id;
    await krmLibrary.save();

    const cityStaff = await User.create({
      name: 'Priya Verma',
      email: 'admin@ncrtechlibrary.in',
      password: 'password123',
      phone: '9811054321',
      role: 'staff',
      library: cityLibrary._id,
    });
    cityLibrary.owner = cityStaff._id;
    await cityLibrary.save();

    // 3. Create Students / Customers
    const student1 = await User.create({
      name: 'Vipin Tanwar',
      email: 'student@krmu.edu.in',
      password: 'password123',
      phone: '9876543210',
      role: 'student',
      library: krmLibrary._id,
    });

    const student2 = await User.create({
      name: 'Ananya Gupta',
      email: 'ananya@krmu.edu.in',
      password: 'password123',
      phone: '9876501234',
      role: 'student',
      library: krmLibrary._id,
    });

    const student3 = await User.create({
      name: 'Rohan Mehta',
      email: 'rohan@ncrtechlibrary.in',
      password: 'password123',
      phone: '9810099887',
      role: 'student',
      library: cityLibrary._id,
    });

    const [mem1, mem2, mem3] = await Member.create([
      {
        user: student1._id,
        library: krmLibrary._id,
        memberCode: 'MEM-25071',
        name: student1.name,
        email: student1.email,
        phone: student1.phone,
        rollNumber: '2501350071',
        department: 'B.Tech – CSE',
        status: 'active',
      },
      {
        user: student2._id,
        library: krmLibrary._id,
        memberCode: 'MEM-25088',
        name: student2.name,
        email: student2.email,
        phone: student2.phone,
        rollNumber: '2501350088',
        department: 'B.Tech – AI & ML',
        status: 'active',
      },
      {
        user: student3._id,
        library: cityLibrary._id,
        memberCode: 'MEM-10421',
        name: student3.name,
        email: student3.email,
        phone: student3.phone,
        rollNumber: 'NCR-421',
        department: 'Software Engineering',
        status: 'active',
      },
    ]);

    // 4. Create Books for KRMU Library
    const krmBooks = await Book.create([
      {
        library: krmLibrary._id,
        title: 'Database System Concepts',
        author: 'Abraham Silberschatz, Henry F. Korth',
        isbn: '978-0078022159',
        category: 'Database Systems',
        publisher: 'McGraw-Hill',
        publishedYear: 2020,
        totalCopies: 6,
        availableCopies: 5,
        shelfLocation: 'CS-101',
        description: 'Comprehensive guide to relational databases, SQL, transactions, and NoSQL concepts.',
        addedBy: krmStaff._id,
      },
      {
        library: krmLibrary._id,
        title: 'Introduction to Algorithms (CLRS)',
        author: 'Thomas H. Cormen, Charles E. Leiserson',
        isbn: '978-0262046305',
        category: 'Algorithms',
        publisher: 'MIT Press',
        publishedYear: 2022,
        totalCopies: 5,
        availableCopies: 4,
        shelfLocation: 'CS-104',
        description: 'Standard textbook covering data structures, graph algorithms, and dynamic programming.',
        addedBy: krmStaff._id,
      },
      {
        library: krmLibrary._id,
        title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
        author: 'Robert C. Martin',
        isbn: '978-0132350884',
        category: 'Software Engineering',
        publisher: 'Prentice Hall',
        publishedYear: 2019,
        totalCopies: 4,
        availableCopies: 4,
        shelfLocation: 'SE-202',
        description: 'Best practices for writing readable, maintainable, and scalable software.',
        addedBy: krmStaff._id,
      },
      {
        library: krmLibrary._id,
        title: 'MongoDB: The Definitive Guide',
        author: 'Shannon Bradshaw, Kristina Chodorow',
        isbn: '978-1491954461',
        category: 'Database Systems',
        publisher: "O'Reilly Media",
        publishedYear: 2020,
        totalCopies: 5,
        availableCopies: 5,
        shelfLocation: 'CS-109',
        description: 'Deep dive into document-oriented modeling, indexing, aggregation pipelines, and sharding.',
        addedBy: krmStaff._id,
      },
      {
        library: krmLibrary._id,
        title: 'Operating System Concepts',
        author: 'Abraham Silberschatz, Peter B. Galvin',
        isbn: '978-1119456339',
        category: 'Operating Systems',
        publisher: 'Wiley',
        publishedYear: 2021,
        totalCopies: 5,
        availableCopies: 5,
        shelfLocation: 'OS-115',
        description: 'Processes, threads, scheduling, deadlocks, memory management, and file systems.',
        addedBy: krmStaff._id,
      },
      {
        library: krmLibrary._id,
        title: 'Computer Networking: A Top-Down Approach',
        author: 'James F. Kurose, Keith W. Ross',
        isbn: '978-0136681557',
        category: 'Networking',
        publisher: 'Pearson',
        publishedYear: 2021,
        totalCopies: 4,
        availableCopies: 4,
        shelfLocation: 'NW-301',
        description: 'Internet architecture, HTTP, TCP/IP, routing protocols, and network security.',
        addedBy: krmStaff._id,
      },
      {
        library: krmLibrary._id,
        title: 'Designing Data-Intensive Applications',
        author: 'Martin Kleppmann',
        isbn: '978-1449373320',
        category: 'System Design',
        publisher: "O'Reilly Media",
        publishedYear: 2019,
        totalCopies: 3,
        availableCopies: 2,
        shelfLocation: 'SD-405',
        description: 'Big ideas behind reliable, scalable, and maintainable distributed data systems.',
        addedBy: krmStaff._id,
      },
      {
        library: krmLibrary._id,
        title: 'Artificial Intelligence: A Modern Approach',
        author: 'Stuart Russell, Peter Norvig',
        isbn: '978-0134610993',
        category: 'Artificial Intelligence',
        publisher: 'Pearson',
        publishedYear: 2021,
        totalCopies: 4,
        availableCopies: 4,
        shelfLocation: 'AI-501',
        description: 'Search algorithms, machine learning, neural networks, NLP, and intelligent agents.',
        addedBy: krmStaff._id,
      },
    ]);

    // 5. Create Books for Delhi NCR Library
    await Book.create([
      {
        library: cityLibrary._id,
        title: 'System Design Interview – An Insider’s Guide',
        author: 'Alex Xu',
        isbn: '978-1736049112',
        category: 'System Design',
        publisher: 'ByteByteGo',
        publishedYear: 2022,
        totalCopies: 4,
        availableCopies: 4,
        shelfLocation: 'B-01',
        description: 'Practical blueprints for designing scalable real-world web systems.',
        addedBy: cityStaff._id,
      },
      {
        library: cityLibrary._id,
        title: 'You Don’t Know JS Yet',
        author: 'Kyle Simpson',
        isbn: '978-1091210099',
        category: 'Web Development',
        publisher: 'Independently Published',
        publishedYear: 2020,
        totalCopies: 5,
        availableCopies: 5,
        shelfLocation: 'B-04',
        description: 'Core mechanisms of JavaScript including scopes, closures, and async programming.',
        addedBy: cityStaff._id,
      },
      {
        library: cityLibrary._id,
        title: 'Atomic Habits',
        author: 'James Clear',
        isbn: '978-0735211292',
        category: 'Self-Development',
        publisher: 'Avery',
        publishedYear: 2018,
        totalCopies: 6,
        availableCopies: 6,
        shelfLocation: 'G-12',
        description: 'Proven framework for building good habits and breaking bad ones.',
        addedBy: cityStaff._id,
      },
    ]);

    // 6. Create Sample Loans
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    await Loan.create([
      {
        library: krmLibrary._id,
        book: krmBooks[0]._id,
        member: mem1._id,
        user: student1._id,
        issuedBy: krmStaff._id,
        issueDate: new Date(now - 3 * dayMs),
        dueDate: new Date(now + 11 * dayMs),
        status: 'issued',
        notes: 'DBMS Capstone reference book',
      },
      {
        library: krmLibrary._id,
        book: krmBooks[1]._id,
        member: mem2._id,
        user: student2._id,
        issuedBy: krmStaff._id,
        issueDate: new Date(now - 18 * dayMs),
        dueDate: new Date(now - 4 * dayMs), // Overdue sample
        status: 'issued',
        notes: 'Semester exam preparation',
      },
      {
        library: krmLibrary._id,
        book: krmBooks[6]._id,
        member: mem1._id,
        user: student1._id,
        issuedBy: krmStaff._id,
        issueDate: new Date(now - 2 * dayMs),
        dueDate: new Date(now + 12 * dayMs),
        status: 'issued',
        notes: 'Issued via Student Portal',
      },
      {
        library: krmLibrary._id,
        book: krmBooks[2]._id,
        member: mem1._id,
        user: student1._id,
        issuedBy: krmStaff._id,
        issueDate: new Date(now - 25 * dayMs),
        dueDate: new Date(now - 11 * dayMs),
        returnDate: new Date(now - 12 * dayMs),
        status: 'returned',
        fineAmount: 0,
        finePaid: true,
        notes: 'Returned on time',
      },
    ]);

    console.log('\nSeed data inserted successfully! Demo Accounts:');
    console.log('------------------------------------------------------------');
    console.log('KRMU Librarian (Admin): librarian@krmu.edu.in  / password123');
    console.log('KRMU Student (Customer): student@krmu.edu.in   / password123');
    console.log('NCR Hub Admin:          admin@ncrtechlibrary.in / password123');
    console.log('------------------------------------------------------------');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed Error:', error);
    process.exit(1);
  }
};

seedData();
