const mongoose = require('mongoose');
const { mongodbUri } = require('../src/config/env');
const Organization = require('../src/models/Organization');
const Event = require('../src/models/Event');
const Announcement = require('../src/models/Announcement');
const Notice = require('../src/models/Notice');
const User = require('../src/models/User');

function offsetDays(days, hours = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  if (hours) {
    date.setHours(date.getHours() + hours);
  }
  return date;
}

async function seed() {
  if (!mongodbUri) {
    throw new Error('MONGODB_URI is missing. Copy .env.example to .env and set it.');
  }

  await mongoose.connect(mongodbUri, { serverSelectionTimeoutMS: 10000 });

  const orgSpecs = [
    {
      name: 'Science Club',
      description: 'Student organization for science fairs, lab tours, and study groups.',
      links: [{ label: 'Club Page', url: 'https://example.com/science-club' }],
    },
    {
      name: 'Arts Club',
      description: 'Student organization for visual arts, exhibits, and creative workshops.',
      links: [{ label: 'Portfolio', url: 'https://example.com/arts-club' }],
    },
    {
      name: 'Tech Guild',
      description: 'Student organization for coding jams, UI clinics, and hardware demos.',
      links: [{ label: 'Guild Portal', url: 'https://example.com/tech-guild' }],
    },
    {
      name: 'Debate Society',
      description: 'Student organization for public speaking, parliamentary debate, and forums.',
      links: [{ label: 'Society Info', url: 'https://example.com/debate-society' }],
    },
  ];

  const orgByName = {};
  for (const spec of orgSpecs) {
    await Organization.updateOne(
      { name: spec.name },
      {
        $set: {
          description: spec.description,
          links: spec.links,
          status: 'published',
        },
        $setOnInsert: { name: spec.name },
      },
      { upsert: true },
    );
    orgByName[spec.name] = await Organization.findOne({ name: spec.name }).select('_id');
  }

  const events = [
    {
      title: 'Club open house',
      description: 'Meet the officers, tour the lab spaces, and sign up for semester committees.',
      organizationId: orgByName['Science Club']._id,
      category: 'Academic',
      start: offsetDays(3),
      end: offsetDays(3, 2),
      venue: 'Student Center Hall A',
      link: 'https://example.com/club-open-house',
      cancelled: false,
    },
    {
      title: 'Campus hackathon kickoff',
      description: 'Team formation, problem statements, and mentor office hours for all participants.',
      organizationId: orgByName['Tech Guild']._id,
      category: 'Technology',
      start: offsetDays(5),
      end: offsetDays(5, 4),
      venue: 'Innovation Lab 204',
      link: 'https://example.com/hackathon',
      cancelled: false,
    },
    {
      title: 'Autumn sketchbook showcase',
      description: 'Exhibition featuring student illustrations, zines, and printmaking.',
      organizationId: orgByName['Arts Club']._id,
      category: 'Arts & Culture',
      start: offsetDays(7),
      end: offsetDays(7, 3),
      venue: 'Fine Arts Gallery',
      link: 'https://example.com/showcase',
      cancelled: false,
    },
    {
      title: 'Novice debate scrimmage',
      description: 'Practice round for first-time speakers; rescheduled for next term.',
      organizationId: orgByName['Debate Society']._id,
      category: 'Competition',
      start: offsetDays(10),
      end: offsetDays(10, 2),
      venue: 'Humanities Room 105',
      link: '',
      cancelled: true,
    },
  ];

  for (const event of events) {
    await Event.updateOne(
      { title: event.title },
      { $set: { ...event, status: 'published' } },
      { upsert: true },
    );
  }

  const announcements = [
    {
      title: 'Scholarship reminder',
      body: 'Applications for the creative arts and humanities grant close at the end of the month.',
      organizationId: orgByName['Arts Club']._id,
      category: 'Announcement',
      link: '',
      expiryDate: offsetDays(14),
    },
    {
      title: 'Lab volunteer sign-ups open',
      body: 'Call for student volunteers to assist with upcoming science week booths.',
      organizationId: orgByName['Science Club']._id,
      category: 'Recruitment',
      link: 'https://example.com/volunteers',
      expiryDate: offsetDays(10),
    },
    {
      title: 'Git & GitHub clinic notes posted',
      body: 'Slides and starter repositories from last week are now available online.',
      organizationId: orgByName['Tech Guild']._id,
      category: 'Resources',
      link: 'https://example.com/git-notes',
      expiryDate: offsetDays(21),
    },
  ];

  for (const announcement of announcements) {
    await Announcement.updateOne(
      { title: announcement.title },
      {
        $set: {
          ...announcement,
          publishedAt: new Date(),
          status: 'published',
        },
      },
      { upsert: true },
    );
  }

  const notices = [
    {
      venueName: 'Library',
      noticeType: 'Closure',
      affectedStart: offsetDays(-1),
      affectedEnd: offsetDays(2),
      details: 'Second-floor reading wing is closed for electrical inspection.',
    },
    {
      venueName: 'Main Gymnasium',
      noticeType: 'Maintenance',
      affectedStart: offsetDays(-1),
      affectedEnd: offsetDays(4),
      details: 'Floor resurfacing in progress; indoor sports activities are paused.',
    },
    {
      venueName: 'Campus Auditorium',
      noticeType: 'Schedule Advisory',
      affectedStart: offsetDays(0),
      affectedEnd: offsetDays(5),
      details: 'Lighting and audio checks scheduled during afternoon hours.',
    },
    {
      venueName: 'Engineering Building Room 302',
      noticeType: 'Equipment Upgrade',
      affectedStart: offsetDays(-1),
      affectedEnd: offsetDays(3),
      details: 'Projector and workstation maintenance; classes relocated to Room 305.',
    },
    {
      venueName: 'University Oval',
      noticeType: 'Weather Advisory',
      affectedStart: offsetDays(0),
      affectedEnd: offsetDays(2),
      details: 'Track lanes closed after heavy rain until grounds inspection is complete.',
    },
    {
      venueName: 'Student Union Lounge',
      noticeType: 'Reserved',
      affectedStart: offsetDays(0),
      affectedEnd: offsetDays(4),
      details: 'Reserved for student organization orientation booths during midday hours.',
    },
    {
      venueName: 'Chemistry Lab Wing',
      noticeType: 'Safety Notice',
      affectedStart: offsetDays(-1),
      affectedEnd: offsetDays(6),
      details: 'Ventilation testing underway; authorized lab personnel only.',
    },
    {
      venueName: 'Rizal Hall',
      noticeType: 'Closure',
      affectedStart: offsetDays(0),
      affectedEnd: offsetDays(3),
      details: 'Closed for annual fire safety and emergency lighting inspection.',
    },
  ];

  for (const notice of notices) {
    await Notice.updateOne(
      { venueName: notice.venueName, noticeType: notice.noticeType },
      { $set: { ...notice, status: 'published' } },
      { upsert: true },
    );
  }

  let officerCount = 0;
  const officerPassword = process.env.SEED_OFFICER_PASSWORD;
  if (officerPassword) {
    const officers = [
      { email: 'maria.santos@ganap.edu', org: 'Science Club' },
      { email: 'carlos.reyes@ganap.edu', org: 'Arts Club' },
      { email: 'anna.lim@ganap.edu', org: 'Tech Guild' },
      { email: 'paolo.garcia@ganap.edu', org: 'Debate Society' },
      { email: 'elena.cruz@ganap.edu', org: 'Tech Guild' },
    ];
    const passwordHash = await User.hashPassword(officerPassword);
    for (const officer of officers) {
      await User.updateOne(
        { email: officer.email },
        {
          $set: {
            passwordHash,
            role: 'officer',
            active: true,
            organizationId: orgByName[officer.org]._id,
          },
        },
        { upsert: true, runValidators: true },
      );
      officerCount += 1;
    }
  } else {
    console.log('SEED_OFFICER_PASSWORD not set; skipped officer account seeding.');
  }

  console.log(
    `Seeded ${orgSpecs.length} organizations, ${events.length} events, ${announcements.length} announcements, ${notices.length} notices, and ${officerCount} officers.`,
  );
}

seed()
  .catch((err) => {
    console.error('Demo seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
