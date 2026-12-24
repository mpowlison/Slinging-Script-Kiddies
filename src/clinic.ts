import type { Progress } from './progress'
import { employees } from './roster'

// One intake question per campaign transition, followed by two patient / doctor exchanges.
type Visit = [string, [string, string], [string, string]]
export const visits: Visit[] = [
  ['When did you first feel the urge to launch office furniture?',
    ['Around ticket 47,392.', 'Start numbering tickets backwards. When you reach zero, the next one is somebody else’s childhood.'],
    ['The chair started it.', 'Bring it to couples therapy. I’ll bill you separately for each of its five little feet.']],
  ['What comes to mind when I say “Password123”?',
    ['My entire department.', 'Try a trust fall. Have everyone stand behind you, then announce it’s a voluntary training exercise.'],
    ['My first goldfish.', 'Call your next fish “Incorrect.” That way the computer will always remember him.']],
  ['How did that meeting make you feel?',
    ['Like an email.', 'Lie very still in Drafts. If anyone asks, you’re waiting on Legal.'],
    ['I lost an hour.', 'Book a two-hour meeting to find it. Invite everyone who was near the hour when it vanished.']],
  ['How much coffee is a normal amount?',
    ['One mug.', 'Excellent. I know a potter who does hot tubs with handles.'],
    ['I can hear colors.', 'Ask beige what it wants. It’s been running this office for years.']],
  ['You defeated a teenager in his basement. Proud?',
    ['Very.', 'Have his mother sign your performance review. She’s the only adult who saw the whole thing.'],
    ['He had a nicer chair.', 'Write a letter to the chair you wish you’d had. Then launch it. The chair, obviously.']],
  ['That email says you’ve won a yacht. What do you feel?',
    ['Seasick.', 'Request a remote yacht. You’ll still owe the marina three days a week in person.'],
    ['Finally appreciated.', 'List the yacht as a dependent. It’s already doing more for your morale than management.']],
  ['Someone clicked it. What’s your first instinct?',
    ['Scream into a pillow.', 'Use a conference speaker instead. The pillow hasn’t done anything wrong.'],
    ['Find out who.', 'Organize a murder mystery lunch. Don’t tell them which department is the victim.']],
  ['What keeps you in the reply-all chain?',
    ['Fear of missing out.', 'Print the thread on a scarf. Now you can feel included and slowly unravel.'],
    ['I asked to be removed.', 'Ask again, but this time use a company-wide poll to see if everyone heard you.']],
  ['What are you fishing for out there?',
    ['A compliment.', 'Put “Great work!” in your out-of-office reply. Email yourself every morning.'],
    ['A quiet weekend.', 'Rename Monday “Saturday.” Payroll will take care of the rest.']],
  ['You beat the Phisherman. What did you learn?',
    ['Never take the bait.', 'Apply that to your salary. Let the offer float past until they start getting nervous.'],
    ['I need a vacation.', 'Set your desktop to a beach. I’ll fax HR to deduct five days.']],
  ['Tell me about your relationship with the printer.',
    ['It says I’m offline.', 'Respect its reality. Stand in the supply closet until it comes looking for you.'],
    ['It keeps jamming.', 'Buy it a tiny bass guitar. Maybe this is the career it actually wanted.']],
  ['What’s your plan for unplanned maintenance?',
    ['Panic.', 'Schedule the panic for yesterday. Look at that. You survived.'],
    ['Blame the network.', 'Bring the network in next week. I’d love to hear its side, especially if it’s intermittent.']],
  ['How many bars of emotional Wi-Fi do you have?',
    ['One bar.', 'Stand on a filing cabinet with both arms up. Congratulations, you’re middle management.'],
    ['Full signal. No connection.', 'Marry the router for the dental plan. Connection can come later.']],
  ['What do you see in this inkblot?',
    ['A tangled cable.', 'Give each end a different job title. They’ll never have to meet again.'],
    ['My org chart.', 'Turn it upside down. You’re in charge now. My invoice is on your desk.']],
  ['Do you think that toaster was self-aware?',
    ['More than my boss.', 'Nominate it for director. At least it pops up when the work is done.'],
    ['It called me Dad.', 'Start a college fund. Those little slots take debit cards, right?']],
  ['What would you save on a sinking pirate ship?',
    ['The backup.', 'Give it a tiny life jacket. Write “PRIMARY” on it so it feels important.'],
    ['The rum.', 'File it under liquid assets. Finance loves it when we speak their language.']],
  ['X marks the spot. What’s buried there?',
    ['My oldest ticket.', 'Dig it up and count the rings. We may qualify for a historic preservation grant.'],
    ['My will to work.', 'Leave a forwarding address. If it comes back on its own, charge it rent.']],
  ['How do you handle an unexpected patch?',
    ['Cover one eye.', 'Cover the other one too. Now you have zero visible issues.'],
    ['Read the release notes.', 'Read them to the server at bedtime. Skip the bit about end of life.']],
  ['How did it feel to walk the plank?',
    ['Like onboarding.', 'Walk backwards next time. That’s offboarding, and it comes with a survey.'],
    ['Surprisingly stable.', 'Promote the plank to infrastructure lead. It’s already supporting the entire team.']],
  ['The captain is gone. Who’s steering?',
    ['Nobody.', 'Wonderful. Call it a flat hierarchy and sell the wheel.'],
    ['We take turns.', 'Give everyone a wheel. If the ship goes in circles, call it agile.']],
  ['If you went to the moon, what would you miss?',
    ['My team.', 'Take them along as carry-on. Fold them carefully along the dotted reporting lines.'],
    ['Stand-up, with luck.', 'Tell them you’re on lunar time. A day lasts a month. Bill accordingly.']],
  ['Your portfolio is down. How far?',
    ['Rock bottom.', 'Buy the rock. You’ve finally found something tangible.'],
    ['I stopped checking.', 'Tape a little green arrow to the screen. I use one on my patient satisfaction scores.']],
  ['Can you put a price on happiness?',
    ['No.', 'Try a subscription. Make the first seven smiles free and hide Cancel behind a fern.'],
    ['About twelve bucks.', 'Round it up to fifteen. The rest is a convenience fee for feeling anything at all.']],
  ['It’s Friday at 4:59. Your phone rings.',
    ['I answer.', 'Say “I love you” before they can speak. One of you will hang up.'],
    ['I let it ring.', 'Teach it the second verse. You’re going to be here all night.']],
  ['Who deserves the golden parachute?',
    ['The whole team.', 'Share one. We’ll run a workshop on who gets to pull the cord.'],
    ['The intern.', 'Give them the company too. They’re the only one who remembers where we parked it.']],
  ['The auditor wants evidence of personal growth.',
    ['I’m taller now.', 'Submit a photo in your chair at maximum height. Redact the lever.'],
    ['I have no evidence.', 'Grow a bean in a paper cup. Put your badge on it. I’ll be a reference.']],
  ['Do you trust me yet?',
    ['Absolutely.', 'Excellent. Let me talk to your wallet alone for a few minutes.'],
    ['You’re a rubber duck.', 'That’s a projection. Please turn off the projector. It’s melting my tail.']],
  ['Tell me about your motherboard.',
    ['Very controlling.', 'Move out of the case. Start small. A studio apartment with two USB ports.'],
    ['We barely talk.', 'Send her a birthday card that just says BEEP. She’ll know what it means.']],
  ['The citadel fell. What’s left on your mind?',
    ['A little space.', 'I told Staffing you wanted space. Pack a toothbrush and three months of oxygen.'],
    ['The quiet.', 'That’s the vacuum of space. I had to pay extra for a quiet carriage.']],
  ['Ground control says you’re breaking up.',
    ['We can still be friends.', 'Good. Ask for your records back before they change the launch codes.'],
    ['I need better reception.', 'Stand by the window. Not that one. That one opens.']],
  ['How are you coping with zero gravity?',
    ['I feel lighter.', 'We weighed your inbox separately. It’s developing its own gravity.'],
    ['My lunch floated off.', 'It’s coming round again in ninety minutes. Have a fork ready.']],
  ['What does Earth look like from up here?',
    ['A little blue.', 'I can see her Thursday. Does she have a parent planet who can drive her?'],
    ['A loading icon.', 'Don’t touch anything. Last time we restarted it we lost the dinosaurs.']],
  ['Mission control wants an estimated return time.',
    ['Five minutes.', 'You said that an orbit ago. I’ve put a little tick next to consistency.'],
    ['I’m working remotely.', 'Fine, but your commute is now measured in light and Payroll only covers bus fare.']],
  ['One last launch. What’s your plan after this?',
    ['Retire in peace.', 'Take my practice. The chair reclines, the hours are short, and nobody checks the diploma.'],
    ['Never see you again.', 'Book a recurring appointment to work through that. I’ve put us down for every Tuesday until the sun explodes.']],
]

// Inline art keeps the office and its questionably qualified resident in the offline build.
const doctor = `<svg class="doctor" role="img" aria-label="Dr. Quack, a rubber duck psychiatrist in a tweed jacket" viewBox="0 0 300 280" stroke="#12132f" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
 <defs>
  <linearGradient id="leather" x2="0" y2="1"><stop stop-color="#ff668e"/><stop offset="1" stop-color="#80205d"/></linearGradient>
  <linearGradient id="feathers" x2=".3" y2="1"><stop stop-color="#fff583"/><stop offset=".6" stop-color="#ffcf20"/><stop offset="1" stop-color="#f28b12"/></linearGradient>
 </defs>
 <ellipse cx="145" cy="258" rx="132" ry="14" fill="#090a2a" opacity=".5" stroke="none"/>
 <rect x="40" y="60" width="176" height="188" rx="50" fill="url(#leather)"/>
 <path d="M52 139V99Q58 67 100 72" fill="none" stroke="#ffadbd"/>
 <path d="M62 246Q54 129 134 133Q216 130 224 246" fill="#3db5b9"/>
 <path d="M100 149L163 240L176 147" fill="#fbfbff"/><path d="M130 177L150 166L171 178L156 192L164 229L142 207L147 190Z" fill="#ff3575" stroke-width="4"/>
 <path d="M100 147L81 179L107 181L99 198L159 234L115 148Z" fill="#7df6db"/>
 <g class="quack-head">
 <path d="M74 97Q63 44 123 32L108 13Q136 10 152 27L158 9Q177 14 180 34Q233 43 224 111Q217 171 140 163Q73 161 74 97Z" fill="url(#feathers)"/>
 <path d="M104 57Q120 42 145 43" stroke="#fffcc3" fill="none"/>
 <path d="M184 99Q208 83 228 99Q255 100 257 112Q253 130 228 130Q192 162 163 125Q150 109 184 99Z" fill="#ff8831"/>
 <path d="M173 118Q196 131 232 119" fill="none" stroke-width="4"/>
 <path d="M74 83L116 94M173 89L196 88"/>
 <g fill="#c4fbff" stroke-width="7"><circle cx="144" cy="91" r="29"/><ellipse cx="216" cy="86" rx="22" ry="26"/></g>
 <path d="M123 59L146 53M205 46L223 56"/>
 <g fill="#14132f" stroke="none"><ellipse cx="156" cy="92" rx="6" ry="10"/><ellipse cx="224" cy="87" rx="5" ry="9"/></g>
 <path d="M127 91L142 76M202 86L214 73" stroke="white"/>
 <path d="M96 118L114 124M101 129L110 132" stroke="#ff9441"/>
 </g>
 <rect x="26" y="201" width="226" height="52" fill="url(#leather)" rx="18"/>
 <g transform="rotate(13 211 212)"><rect x="165" y="157" width="97" height="101" rx="8" fill="#754163"/><rect x="174" y="165" width="79" height="84" fill="#fff4cc" stroke-width="3"/><rect x="196" y="150" width="35" height="21" rx="5" fill="#98c7ec"/><path d="M188 186H225M188 199H239M188 213H214" stroke-width="4" stroke="#73688e"/><path d="M189 236l10-8 3 10 13-12 3 7 17-6" fill="none" stroke="#e34064" stroke-width="4"/></g>
 <path d="M100 186L180 216L194 229L174 228L94 200Z" fill="#ff6d36"/>
 <path d="M85 187Q104 173 133 196Q155 220 119 222Q86 225 85 187Z" fill="url(#feathers)"/>
 <path d="M256 195Q286 187 278 218Q271 237 249 230Q234 214 256 195Z" fill="url(#feathers)"/>
</svg>`

// At world boundaries Quack follows up on an earlier answer, if it was recorded.
const followUps: Record<number, [number, string, string]> = {
  5: [1, 'How’s the countdown from ticket 47,392 going?', 'Your chair came in alone. It says you’ve grown distant.'],
  10: [6, 'Good news. Your seasickness qualifies you for a land yacht.', 'The yacht sent a thank-you card. More than I can say for your boss.'],
  15: [11, 'The printer called. It still can’t see you.', 'The printer’s band got a gig. They’re opening for Paper Tray Two.'],
  20: [16, 'Your backup made it ashore. It wants its own room.', 'Finance drank the liquid assets.'],
  25: [24, 'The caller says they love you too. It’s the dentist.', 'Your phone has made it to the chorus.'],
  30: [27, 'Your wallet and I have reached an understanding.', 'You were right about the rubber. Please don’t tell my tailor.'],
  34: [1, 'Last ticket. I saved number one for you.', 'Your chair is in the waiting room. It wants to try again.'],
}

function chart(destination: number, answer: number | undefined, p: Progress) {
  if (!answer) {
    const followUp = followUps[destination]
    const earlier = followUp && p.answers[followUp[0]]
    return earlier === 1 || earlier === 2 ? followUp[earlier] : employees[p.hero].note
  }
  const last = destination - 1
  const result = p.stars[last] === 3 ? 'Three stars! I’ll tell your inner critic to take the bus home.'
    : p.ducks.includes(last) ? 'You found a duck. Did he mention where he’s staying? He owes me rent.'
    : p.stars[last] === 2 ? 'Two stars. Good boundaries. You left one for the next patient.'
    : 'One star. Same as my practice. We’re still here.'
  const previous = p.answers[last]
  const pattern = previous !== 1 && previous !== 2 ? '' : previous === answer ? ' Same box again. A creature of habit.' : ' You switched boxes. I’ll record that as growth.'
  return result + pattern
}

export type Appointment =
  | { kind: 'launch'; level: number; instant: boolean }
  | { kind: 'walkIn'; question: number }
  | { kind: 'review'; won: boolean; shots: number; score: number; enemies: number }

const intake: Visit = [
  'Before we start, what brings you to my office?',
  ['The employee handbook.', 'Excellent. Fold it twice and put it under the wobbly leg of your launcher.'],
  ['A very large rubber band.', 'Let’s work on letting go. Preferably while facing away from my office.'],
]

function review(a: Extract<Appointment, { kind: 'review' }>): Visit {
  if (a.won) return [
    a.shots === 1 ? 'One launch and the ticket is closed. How will you fill the remaining seven hours?'
      : `${a.shots} launches, ${a.score.toLocaleString()} points. Who gets the credit?`,
    ['I’ll write a report.', 'Leave out the part where you enjoyed it. They’ll make it your job.'],
    ['I’ll tell my manager.', 'Too late. Your manager has already accepted an award for your excellent work.'],
  ]
  return [
    a.enemies ? `${a.enemies} still online after ${a.shots} launches. What did we learn?`
      : `Everyone’s offline, but the challenge failed at ${a.score.toLocaleString()} points. What did we miss?`,
    ['I need a different angle.', a.enemies ? 'Aim for the supports. Unlike management, they actually hold the team up.' : 'Read the objective again. Even I occasionally read the chart.'],
    ['I need a break.', 'Approved. Take two deep breaths and one office chair. Return only the chair.'],
  ]
}

export function consultation(a: Appointment, answer: number | undefined, p: Progress) {
  const topic = a.kind === 'review' ? review(a) : a.kind === 'walkIn' ? visits[a.question]
    : a.level === 0 ? intake : visits[a.level - 1]
  const [question, first, second] = topic
  const title = a.kind === 'review' ? 'PERFORMANCE REVIEW' : a.kind === 'walkIn' ? 'WALK-IN VISIT' : 'MANDATORY THERAPY'
  const subtitle = a.kind === 'launch' ? `LEVEL ${a.level + 1}` : a.kind === 'walkIn' ? 'OFFICE HOURS' : a.won ? 'VICTORY' : 'DEFEAT'
  const proceed = a.kind === 'review' ? 'VIEW RESULTS' : a.kind === 'walkIn' ? 'RETURN TO MENU' : 'IGNORE ADVICE &amp; LAUNCH'
  const response = answer === 1 ? first : second
  return `<section class="panel clinic" aria-labelledby="clinic-title">
    <header><h2 id="clinic-title">${title}</h2>${a.kind === 'review' ? '<button class="chip" data-go="reviewDone">RESULTS</button>' : '<button class="chip" data-go="home">MENU</button>'}</header>
    <div class="office">${doctor}
      <div class="case"><small>STAFF PSYCHIATRIST • ${subtitle}</small>
      <h3>Dr. Quack, M.D.</h3>
      <p class="diagnosis" aria-live="polite">${answer ? response[1] : question}</p>
            ${a.kind === 'launch' && a.level > 1 ? `<p class="chart-note">${chart(a.level, answer, p)}</p>` : ''}</div>
    </div>
    ${answer ? `<div class="bill">${response[0]}<strong> BILLED: 1 FULL HOUR</strong></div>
      <button class="action" data-go="discharge">${proceed}</button>` :
      `<div class="answers">${[first,second].map(([line],i)=>`<button class="chip" data-go="reply:${i+1}">${line}</button>`).join('')}</div>`}
  </section>`
}
