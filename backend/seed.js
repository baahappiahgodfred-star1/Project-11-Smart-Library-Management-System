import 'dotenv/config';
import { pathToFileURL } from 'node:url';

import { connectDB, disconnectDB } from './config/db.js';
import User from './models/User.js';
import Book from './models/Book.js';
import Loan from './models/Loan.js';

const BOOKS = [
  { title: 'Practical Network Segmentation', author: 'A. Mensah', isbn: '978-0-13-110362-7', genre: 'Security', publishedYear: 2021, publisher: 'Kwame Press', shelf: 'S-01', totalCopies: 4, description: 'Designing flat networks into defensible zones without breaking the applications that live on them.' },
  { title: 'Reading Firewall Logs', author: 'D. Osei', isbn: '978-1-4919-1889-0', genre: 'Security', publishedYear: 2019, publisher: 'Accra Technical', shelf: 'S-02', totalCopies: 3, description: 'What a million log lines are actually telling you, and how to tune the noise out of an IDS.' },
  { title: 'Incident Response Field Notes', author: 'R. Boateng', isbn: '978-0-596-00712-6', genre: 'Security', publishedYear: 2022, publisher: 'Kwame Press', shelf: 'S-03', totalCopies: 2, description: 'Postmortems from real breaches, written up as checklists you can run at 3am.' },
  { title: 'Python for Data Analysis', author: 'W. McKinney', isbn: '978-1-4919-5766-0', genre: 'Technology', publishedYear: 2022, publisher: "O'Reilly", shelf: 'T-01', totalCopies: 5, description: 'Pandas, NumPy and the everyday mechanics of getting a dataset into shape.' },
  { title: 'The Linux Command Line', author: 'W. Shotts', isbn: '978-1-59327-952-3', genre: 'Technology', publishedYear: 2019, publisher: 'No Starch', shelf: 'T-02', totalCopies: 4, description: 'A patient tour of the shell for people who have been avoiding it.' },
  { title: 'Designing Data-Intensive Applications', author: 'M. Kleppmann', isbn: '978-1-4493-7332-0', genre: 'Technology', publishedYear: 2017, publisher: "O'Reilly", shelf: 'T-03', totalCopies: 3, description: 'How storage, replication and consistency actually behave when the network misbehaves.' },
  { title: 'PowerShell in a Month of Lunches', author: 'J. Hicks', isbn: '978-1-6172-9416-6', genre: 'Technology', publishedYear: 2022, publisher: 'Manning', shelf: 'T-04', totalCopies: 2, description: 'Automating Windows administration one short lesson at a time.' },
  { title: 'Storytelling with Data', author: 'C. Nussbaumer Knaflic', isbn: '978-1-119-00225-3', genre: 'Business', publishedYear: 2015, publisher: 'Wiley', shelf: 'B-01', totalCopies: 4, description: 'Why most business charts fail, and the small number of decisions that fix them.' },
  { title: 'Measuring the Cost of Risk', author: 'K. Asante', isbn: '978-0-8144-3661-2', genre: 'Business', publishedYear: 2020, publisher: 'Legon Business', shelf: 'B-02', totalCopies: 3, description: 'Turning a technical risk register into figures a finance director will argue with.' },
  { title: 'Supply Chains That Hold', author: 'F. Adjei', isbn: '978-1-292-09441-6', genre: 'Business', publishedYear: 2023, publisher: 'Legon Business', shelf: 'B-03', totalCopies: 2, description: 'Case studies in cutting operational cost without cutting reliability.' },
  { title: 'The Signal and the Noise', author: 'N. Silver', isbn: '978-0-14-312508-2', genre: 'Science', publishedYear: 2015, publisher: 'Penguin', shelf: 'C-01', totalCopies: 3, description: 'Why so many predictions fail, and what separates the ones that do not.' },
  { title: 'Thinking, Fast and Slow', author: 'D. Kahneman', isbn: '978-0-374-53355-7', genre: 'Science', publishedYear: 2013, publisher: 'FSG', shelf: 'C-02', totalCopies: 4, description: 'The two systems behind human judgement, and where each one reliably goes wrong.' },
  { title: 'A History of Ghana', author: 'W. Ward', isbn: '978-0-04-966016-1', genre: 'History', publishedYear: 2018, publisher: 'Sedco', shelf: 'H-01', totalCopies: 2, description: 'From the Gold Coast trading forts through independence and after.' },
  { title: 'The Fabric of Civilization', author: 'V. Postrel', isbn: '978-1-5416-1760-5', genre: 'History', publishedYear: 2020, publisher: 'Basic Books', shelf: 'H-02', totalCopies: 2, description: 'How textiles quietly drove trade, chemistry and computing.' },
  { title: 'Things Fall Apart', author: 'C. Achebe', isbn: '978-0-385-47454-2', genre: 'Fiction', publishedYear: 1994, publisher: 'Anchor', shelf: 'F-01', totalCopies: 5, description: 'Okonkwo, Umuofia, and the arrival of something that will not leave.' },
  { title: 'Homegoing', author: 'Y. Gyasi', isbn: '978-1-101-97106-2', genre: 'Fiction', publishedYear: 2016, publisher: 'Knopf', shelf: 'F-02', totalCopies: 3, description: 'Two half-sisters in eighteenth century Ghana and the eight generations that follow.' },
  { title: 'Americanah', author: 'C. N. Adichie', isbn: '978-0-307-45592-5', genre: 'Fiction', publishedYear: 2014, publisher: 'Anchor', shelf: 'F-03', totalCopies: 3, description: 'Leaving Lagos, arriving in America, and what happens to a person in between.' },
  { title: 'The Shortest History of Africa', author: 'A. Fraser', isbn: '978-1-6154-9871-4', genre: 'Non-fiction', publishedYear: 2024, publisher: 'The Experiment', shelf: 'N-01', totalCopies: 2, description: 'Fifty thousand years on one continent, compressed without being flattened.' },
  { title: 'Cisco CCNA Study Companion', author: 'T. Lammle', isbn: '978-1-119-65950-8', genre: 'Reference', publishedYear: 2020, publisher: 'Sybex', shelf: 'R-01', totalCopies: 6, description: 'Routing, switching and subnetting for the 200-301 exam.' },
  { title: 'Power BI Cookbook', author: 'G. Deckler', isbn: '978-1-8010-7644-9', genre: 'Reference', publishedYear: 2021, publisher: 'Packt', shelf: 'R-02', totalCopies: 3, description: 'Recipes for DAX, modelling and the reports people will actually open.' },
];

const USERS = [
  { name: 'Godfred Appiah Baah', email: 'librarian@smartlibrary.gh', password: 'Library2026!', role: 'admin', phone: '+233 20 000 0001' },
  { name: 'Akosua Danso', email: 'akosua@smartlibrary.gh', password: 'Library2026!', role: 'librarian', phone: '+233 20 000 0002' },
  { name: 'Kwame Nkrumah Jnr', email: 'kwame@example.com', password: 'Member2026!', role: 'member', phone: '+233 24 111 2222' },
  { name: 'Ama Serwaa', email: 'ama@example.com', password: 'Member2026!', role: 'member', phone: '+233 24 333 4444' },
  { name: 'Yaw Boakye', email: 'yaw@example.com', password: 'Member2026!', role: 'member', phone: '+233 24 555 6666' },
];

const daysFromNow = (n) => new Date(Date.now() + n * 86_400_000);

/**
 * Wipe and repopulate the database.
 * Exported so server.js can call it automatically when running against the
 * throwaway in-memory database, a separate `npm run seed` process would get
 * its own empty instance and the data would never reach the API.
 */
export async function seedDatabase({ quiet = false } = {}) {
  const log = quiet ? () => {} : console.log;

  await Promise.all([User.deleteMany({}), Book.deleteMany({}), Loan.deleteMany({})]);

  const books = await Book.create(
    BOOKS.map((b) => ({ ...b, availableCopies: b.totalCopies }))
  );

  // create() one at a time so the pre-save hooks (hash, membership id) run in order
  const users = [];
  for (const u of USERS) users.push(await User.create(u));

  const members = users.filter((u) => u.role === 'member');
  const bookByTitle = (t) => books.find((b) => b.title === t);

  // A spread of loans: on time, due soon, and one that is clearly overdue, so
  // the dashboard has something real to display the moment you log in.
  const loanPlan = [
    { user: members[0], title: 'Practical Network Segmentation', borrowedDaysAgo: 3, dueInDays: 11 },
    { user: members[0], title: 'Python for Data Analysis', borrowedDaysAgo: 10, dueInDays: 4 },
    { user: members[1], title: 'Storytelling with Data', borrowedDaysAgo: 20, dueInDays: -6 },
    { user: members[1], title: 'Things Fall Apart', borrowedDaysAgo: 1, dueInDays: 13 },
    { user: members[2], title: 'Cisco CCNA Study Companion', borrowedDaysAgo: 25, dueInDays: -11 },
  ];

  for (const plan of loanPlan) {
    const book = bookByTitle(plan.title);
    if (!book) continue;

    await Loan.create({
      book: book._id,
      user: plan.user._id,
      borrowedAt: daysFromNow(-plan.borrowedDaysAgo),
      dueAt: daysFromNow(plan.dueInDays),
      status: 'active',
    });

    await Book.updateOne(
      { _id: book._id },
      { $inc: { availableCopies: -1, timesBorrowed: 1 } }
    );
  }

  // A few closed loans so "most borrowed" is not all zeroes.
  const history = ['Things Fall Apart', 'Cisco CCNA Study Companion', 'The Linux Command Line', 'Python for Data Analysis', 'Homegoing'];
  for (const [i, title] of history.entries()) {
    const book = bookByTitle(title);
    if (!book) continue;

    await Loan.create({
      book: book._id,
      user: members[i % members.length]._id,
      borrowedAt: daysFromNow(-(60 + i * 5)),
      dueAt: daysFromNow(-(46 + i * 5)),
      returnedAt: daysFromNow(-(48 + i * 5)),
      status: 'returned',
    });
    await Book.updateOne({ _id: book._id }, { $inc: { timesBorrowed: 1 } });
  }

  log(`Seeded ${books.length} books, ${users.length} users, ${loanPlan.length + history.length} loans.`);
  log('');
  log('  Admin     librarian@smartlibrary.gh / Library2026!');
  log('  Librarian akosua@smartlibrary.gh    / Library2026!');
  log('  Member    kwame@example.com         / Member2026!');

  return { books: books.length, users: users.length };
}

/** Allow `npm run seed` against a real MONGO_URI. */
const runDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (runDirectly) {
  if (!process.env.MONGO_URI?.trim()) {
    console.error(
      'MONGO_URI is not set.\n' +
        'Seeding a throwaway in-memory database from a separate process would have no effect, \n' +
        'the server creates its own instance and seeds itself automatically. Just run `npm run dev`.'
    );
    process.exit(1);
  }

  await connectDB();
  await seedDatabase();
  await disconnectDB();
  process.exit(0);
}
