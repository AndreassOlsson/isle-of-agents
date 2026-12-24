// Everything about your board lives here. Hand SETUP.md to your agent and it will change this file for you.
//
// The island has eight places. Each one says something about the issue whose worker stands there:
//
//   bench   sat waiting, some day             gate    in line at the scales, holding up what it made: review
//   queue   standing in line, next up         front   at the near edge with a lantern: it needs YOU
//   field   hard at work                      door    knocking on the house: asking another agent
//   camp    asleep until its hour             done    at the table with the others, finished today
//
// A place nobody uses is just scenery, so leave out what you do not have.
export default {
  // What it says up in the corner until a board is connected, and on the tab.
  name: 'Isle of Agents',
  repo: 'https://github.com/AndreassOlsson/isle-of-agents',
  // Who made the island, in small under the name. Leaving it there is all the thanks I'd like.
  by: { name: 'Andreas Olsson', link: 'https://github.com/AndreassOlsson' },

  // Your status names, as Linear shows them (upper or lower case does not matter), and the place each one stands at.
  // These are mine. A status that is not listed is placed by `guess`, then by `byType`.
  statuses: {
    Backlog: 'bench',
    Scheduled: 'camp',
    Todo: 'queue',
    'In Progress': 'field',
    'seeking-response-from-ai': 'door',
    'seeking-response-from-human': 'front',
    'waiting-for-action-from-human': 'front',
    'In Review': 'gate',
    Done: 'done',
  },

  // A label can decide instead, and wins over the status. For example: { 'needs-human': 'front', nightly: 'camp' }
  labels: {},

  // For started issues in a status nobody listed: the first pattern that fits its name.
  guess: [
    [/review|qa\b|test|verify|approv/i, 'gate'],
    [/block|wait|human|input|feedback|question|needs/i, 'front'],
  ],

  // Linear gives every status one of these types, whatever you call it. null leaves those issues off the island.
  byType: {
    triage: 'bench',
    backlog: 'bench',
    unstarted: 'queue',
    started: 'field',
    completed: 'done',
    canceled: null,
    duplicate: null,
  },

  // What is written over their heads, where you want other words than the status itself.
  // For example: { 'waiting-for-action-from-human': 'Your turn' }
  words: {},

  // Workers with a hard hat are agents (at Christmas everybody wears the same one).
  // An issue delegated to an agent in Linear is one; so is one with any of these labels.
  agentLabels: ['agent'],

  // Which issues are on the island at all. team is a key such as 'ENG', or null to choose on the page.
  only: { team: null, label: null, agentsOnly: false },

  // Minutes without news before somebody at work sits down, worn out. Agents and people keep different hours.
  quietAfter: { agents: 45, people: 3 * 24 * 60 },

  // The most recently updated ones come first. The island is roomy up to about 110 in all.
  atMost: { started: 60, unstarted: 20, backlog: 14, completed: 16 },

  // How often the board is read while the page is in view. Linear allows plenty more, and asks nicely that you do not.
  refreshSeconds: 30,

  // 'automatic' follows the calendar (src/seasons/when.js). Or 'winter', 'spring', 'summer', 'halloween'.
  season: 'automatic',

  // Visitors are counted with Vercel Web Analytics on this address only (src/visitors.js). Yours counts nobody, unless you
  // write your own address here and turn Analytics on in Vercel. null: never.
  countVisitorsOn: 'isleofagents.com',

  // The client id of a Linear OAuth app turns on the "Continue with Linear" button. Without one, people paste a key.
  // It is not a secret. Set VITE_LINEAR_CLIENT_ID where you deploy, or write it here.
  linearClientId: import.meta.env?.VITE_LINEAR_CLIENT_ID || '',
};
