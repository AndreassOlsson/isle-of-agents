// The board you see before you connect your own. The tasks are made up, the statuses are the ones in island.config.js, and a
// place the config has no status for is empty here too. One thing changes every few seconds, in the order an issue really goes;
// the rest is up to you.
import config from '../../island.config.js';

// what needs a person: the question, and what one can answer
const ASKS = [
  [
    'Book the train to Gothenburg',
    'The 07:12 is 295 kr. The 09:12 is 410 kr and has a quiet coach. Which one?',
    ['Take 07:12', 'Take 09:12'],
  ],
  [
    'Cancel the gym membership',
    'The form is filled in. It only needs your signature.',
    ['Sign it', 'Keep the gym'],
    1, // the second of the statuses that mean this, if there are two
  ],
  ['Find a birthday present for mum', 'A pottery class, or a really good umbrella?', ['Pottery', 'Umbrella']],
  ['Reply to the landlord about the leak', 'The reply is written, with your photos attached. Send it?', ['Send it', 'Hold on']],
  ['Book a dentist appointment', 'They have Tuesday 08:00 or Friday 15:30.', ['Tuesday', 'Friday']],
  ['Choose a paint colour for the hallway', 'Down to two: warm white or dusty green.', ['Warm white', 'Dusty green']],
  ['Pick a restaurant for Saturday', 'Six of you. The Italian place has 19:00, the ramen place has 20:30.', ['Italian', 'Ramen']],
  ['Renew the passport', 'You have to show up in person. There is a slot on Thursday at 10:20.', ['Book it', 'Another day'], 1],
];
// title | what they are at right now
const JOBS = `Compare home insurance offers|Reading the small print in offer three of five.
Plan the ski weekend|Checking the snow in Sälen.
Sort out the receipts for November|Forty-one down, nine to go.
Write the invitation to the housewarming|On the third way of saying "bring a chair".
Find a second-hand cargo bike|Two good ones in Malmö.
Fix the typos on the website|Found eleven so far.
Summarise the lease in plain words|On page nine of fourteen.
Get three quotes for the kitchen|Two are in, chasing the third.
Make a packing list for Iceland|Arguing with itself about the third jumper.
Prepare Monday's presentation|Slide six of ten.
Translate the manual for the coffee machine|On the part about descaling.
Look into solar panels for the roof|Working out which way the roof faces.
Clean up the photo library|Deleting 212 pictures of the same sunset.
Draft the grant application|On the budget.
Work out the cheapest phone plan|Comparing seven.
Plan a week of dinners|Stuck on Thursday.
Find a plumber who can come this week|Calling the fourth one.
Set up the new printer|Nobody knows why it won't.
Write the speech for the wedding|Looking for a joke that is safe for grandma.
Make a budget for next year|Adding up the coffee.
Check if the car needs a service|Reading the log book.
Transfer the domain name|Waiting for a code.
Turn the interview into an article|Listening to minute 32.
Find a language course in Spanish|Three evenings a week is too many.
Dispute the parking ticket|Measuring the distance to the sign.
Collect feedback from the test users|Nine of twelve have answered.
Make the poster for the concert|On the fourth layout.
Write a reference for a former colleague|Finding a better word than "nice".
Work out the train passes for Europe|Counting travel days.
Update the CV|On the part after 2023.
Return the shoes that didn't fit
Order more printer paper
Book a table for the team lunch
Find someone to feed the cat at Easter
Read up on heat pumps
Cancel the free trial before Friday
Send the thank-you cards
Look for a used piano
Fix the broken link on the contact page
Measure the windows for curtains
Compare electricity contracts
Plan the route for the bike trip
Find the warranty for the dishwasher
Write minutes from Tuesday's meeting
Make a playlist for the party
Book the laundry room
Check the visa rules for Japan
Tidy up the shared folder
Renew the library books
Find a recipe for saffron buns
Update the emergency contacts
Look into a course in ceramics
Ask three moving firms for a price
Register for the half marathon
Rename 400 scanned documents
Find out why the heating bill doubled
Pay the electricity bill
Book the barber
Order new contact lenses
Send the invoice to the bakery
Back up the laptop
Report the broken street light
Find a babysitter for Friday
Post the parcel to Berlin
Cancel the old newspaper
Reserve seats at the cinema
Download the tax papers
Sort the winter clothes for the charity shop
Update the address at the bank
Print the concert tickets
Reply to the school about the trip
Water the plants while you are away
Compare three standing desks
Check the tyre pressure
Find a frame for the poster
Write the ad for the old sofa
Set up the shared calendar
Look up bus times to the airport
Order a cake for Sunday
List everything in the storage room
Plan the garden for spring
Find a good book about bees
Clear out 3,000 unread newsletters
Make an inventory of the wine
Compare travel insurance
Ask for a new bin
Find the best route for the school run
Write a guide for the holiday guests
Get the bike repaired
Look for a summer cabin
Track down the lost suitcase
Check who still owes for the dinner
Make name tags for the workshop
Sell the old phone
Find a tennis partner
Learn what the noise in the fridge means
Schedule the chimney sweep
Compile the best of the group chat
Book a room for the choir
Put the recipes in one place
Figure out the bus card refund
Order firewood
Find an electrician
Draw the seating plan
Look into a dog for real this time
Change the batteries in the smoke alarm
Settle the holiday photos everyone wants
Send flowers to grandma
Ask the council about the tree
Check the opening hours over Christmas
Make a map of good bakeries
Rescue the sourdough
Book the sauna`
  .split('\n')
  .map((l) => l.split('|'));
const DAILY = [
  ['Morning brief', '06:00'],
  ['Pay whatever is due', '07:30'],
  ['Back up the photos', '22:00'],
];
const SAYS = {
  gate: 'Finished. Have a look before it counts.',
  done: 'Done today.',
  queue: 'Next in line.',
  bench: 'Not planned yet.',
  door: 'Asking another agent for advice.',
};
// what the config calls each place: { front: ['seeking-response-from-human', 'waiting-for-action-from-human'], ... }
const CALLED = {};
for (const [status, place] of Object.entries(config.statuses)) if (place) (CALLED[place] ??= []).push(status);
const USUAL = { triage: 'Triage', backlog: 'Backlog', unstarted: 'Todo', started: 'In Progress', completed: 'Done' };
for (const [type, status] of Object.entries(USUAL)) if (config.byType[type]) CALLED[config.byType[type]] ??= [status];
const MIXES = {
  0: { field: 9, queue: 5, bench: 5, gate: 3, done: 4, door: 1 },
  60: { field: 24, queue: 11, bench: 9, gate: 5, done: 10, door: 2 },
  110: { field: 48, queue: 19, bench: 14, gate: 8, done: 17, door: 3 },
};
export function Demo(crowd = 0) {
  const mixed = MIXES[crowd] || MIXES[0];
  let n = 0,
    id = 100,
    ask = 0;
  const next = () => 'ISL-' + (id += 1 + ((id * 7) % 3)),
    F = [];
  const news = (f, minutes) => (f.updated = Date.now() - minutes * 60000),
    set = (f, place, which = 0) => {
      const names = CALLED[place] || [];
      f.place = place;
      f.status = names[which] || names[0] || '';
      f.said = place === 'field' ? f.doing || 'On it.' : f.ask ? f.question : SAYS[place] || '';
      news(f, 0);
      return f;
    };
  const make = (place, [title, doing]) => {
      const f = { id: next(), title, doing, quietAfter: 45 };
      f.agent = (id * 5) % 7 < 4;
      return set(f, place);
    },
    job = () => JOBS[n++ % JOBS.length];
  const question = (f) => {
    const [title, asks, answers, which] = ASKS[ask++ % ASKS.length];
    Object.assign(f, { title, question: asks, ask: answers });
    return set(f, 'front', which);
  };
  for (const [place, k] of Object.entries(mixed)) for (let i = 0; i < k; i++) F.push(make(place, job()));
  for (let i = 0; i < 2; i++) F.push(question(make('queue', job())));
  for (const [title, time] of DAILY)
    F.push({ ...make('camp', [title]), daily: true, agent: false, said: `Every day at ${time}. Asleep until then.` });
  F.filter((f) => f.place === 'field').forEach((f, i) => {
    if (i % 9 !== 4) return;
    news(f, 60);
    f.said = 'Nothing new for an hour. Worn out.';
  });
  const home = {
    get figures() {
      return F.filter((f) => CALLED[f.place]);
    },
  };
  const pick = (place, but) => F.find((f) => f.place === place && !f.daily && f.id !== but),
    put = (f, place) => {
      if (!f) return false;
      F.splice(F.indexOf(f), 1);
      F.push(f);
      f.ask = null;
      set(f, place);
      return true;
    };
  const steps = [
    (b) => put(pick('field', b), 'gate'),
    (b) => put(pick('queue', b), 'field'),
    (b) => put(pick('bench', b), 'queue'),
    (b) => put(pick('gate', b), 'done'),
    (b) => {
      const f = F.filter((f) => f.place === 'done').length > mixed.done && pick('done', b);
      return f && F.splice(F.indexOf(f), 1) && F.push(make('bench', job()));
    },
    (b) => put(pick('queue', b), 'field'),
    (b) => {
      const f = F.filter((f) => f.place === 'front').length < 2 && pick('field', b);
      return f && question(f);
    },
  ];
  let i = 0;
  return {
    home,
    now: () => Date.now(),
    /** Called every few seconds. One thing changes, in the order an issue really goes. but: the one somebody looks at. */
    tick(but) {
      for (let k = 0; k < steps.length; k++) if (steps[i++ % steps.length](but)) break;
      return home;
    },
    put: (id, place) => {
      put(
        F.find((f) => f.id === id),
        place,
      );
      return home;
    },
    add(title) {
      const f = make('queue', [title, 'Just started.']);
      F.push(f);
      return f.id;
    },
  };
}
