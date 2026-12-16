const byId = id => document.getElementById(id)
const steps = [
  ['Awaiting assessment result', 'Assessment result', 'Start with a candidate who has completed the assessment day.', 'Simulate assessment pass'],
  ['Waiting for referee details', 'Candidate receives one link', 'A pass opens one case and queues one invitation for both referee details. Repeated assessment updates reuse the same case.', 'Submit sample referee details'],
  ['One request sent · One exception', 'Only the exception needs a recruiter', 'The business inbox passed verification. The personal address needs an independent check.', 'View sample verification'],
  ['One request sent · One exception', 'Verify the personal-address referee', 'The recruiter calls the business on its published switchboard and confirms Casey supervised Taylor and uses this address for references.', 'Record check and release request'],
  ['Both requests sent', 'Track both requests in one case', 'Try receiving a response or simulating a chase limit, holiday reply or permanent bounce on the second request.', 'Receive sample responses'],
  ['Responses received', 'Read and accept each reference', 'Open each returned reference to see what the referee said. Accept each reference individually after reviewing it.', ''],
]
const laneKeys = ['business', 'exception']
const replacements = {
  noReply: 'No response after the configured chase limit',
  holiday: 'Holiday auto-reply received',
  bounce: 'Permanent delivery failure',
}
const samples = {
  business: {
    title: 'Previous employer', email: 'hr@harbour-events.example.test',
    answers: [
      ['Respondent', 'Harbour Events HR team'],
      ['Did Taylor work for your organisation?', 'Yes. Taylor worked with us from 12 May to 28 September as a casual event assistant.'],
      ['How do you know this?', 'Confirmed against our employment records. Taylor worked event set-up and guest-service shifts.'],
    ],
  },
  exception: {
    title: 'Previous supervisor', email: 'casey@personal-mail.example.test',
    answers: [
      ['Respondent', 'Casey Ellis, former shift supervisor'],
      ['How did you work with Taylor?', 'I directly supervised Taylor on hospitality shifts over two summer seasons.'],
      ['What can you confirm?', 'Taylor signed in on time for the shifts I managed, followed the site briefing and worked well with the front-of-house team.'],
    ],
  },
  replacement: {
    title: 'Replacement employer', email: 'hr@orchard-venues.example.test',
    answers: [
      ['Respondent', 'Orchard Venues HR team'],
      ['Can you confirm the employment?', 'Yes. Taylor worked casual event shifts with our venue team between June and October.'],
      ['How do you know this?', 'Confirmed against the casual staffing rota and attendance records.'],
    ],
  },
}
let step
let lanes
let events
let replacementUsed
let announcement

const oldJourney = ['#index', '#candidate', '#request', '#referee', '#received', '#review', '#reviewed']
if (oldJourney.includes(location.hash)) location.replace('walkthrough.html' + location.hash)

function log(message) {
  events.push(message)
  announcement = message
}

function renderLane(key) {
  const lane = lanes[key]
  byId(key + '-status').textContent = lane.status
  byId(key + '-detail').textContent = lane.detail
  byId(key + '-response').hidden = !lane.received
  byId(key + '-accept').hidden = lane.accepted
  byId(key + '-accept').setAttribute('aria-label', 'Accept reference from ' + lane.record.answers[0][1])
  byId(key + '-accepted').hidden = !lane.accepted
  byId(key + '-summary-label').textContent = ' from ' + lane.record.answers[0][1]
  byId(key + '-email').textContent = lane.record.email
  if (key === 'exception') {
    byId('exception-title').textContent = lane.record.title
    byId('exception-status').dataset.status = lane.attention ? 'Overdue' : lane.accepted ? 'Reviewed' : 'Awaiting reply'
  }
  byId(key + '-answers').replaceChildren(...lane.record.answers.flatMap(([label, answer]) => {
    const term = document.createElement('dt')
    const detail = document.createElement('dd')
    term.textContent = label
    detail.textContent = answer
    return [term, detail]
  }))
}

function render() {
  const [status, title, detail, action] = steps[step]
  const accepted = laneKeys.filter(key => lanes[key].accepted).length
  const needsReplacement = lanes.exception.status === 'Replacement requested'
  const replacementReady = step >= 4 && needsReplacement
  const canReceive = step === 4 || replacementReady
  byId('case-status').textContent = step === 5
    ? (needsReplacement && !accepted ? 'Waiting for replacement' : `${accepted} of 2 references accepted`)
    : needsReplacement ? 'Waiting for replacement' : status
  byId('case-status').dataset.status = accepted === 2 ? 'Reviewed' : 'Awaiting reply'
  byId('action-title').textContent = accepted === 2 ? 'Reference review complete' : replacementReady ? 'Waiting for a replacement referee' : title
  byId('action-detail').textContent = accepted === 2
    ? 'The case shows both accepted responses and who reviewed them. A recruiter still decides whether Taylor can progress.'
    : replacementReady ? 'The candidate gets a link to replace the affected referee. Any returned or accepted first reference stays in the case.' : detail
  byId('advance').hidden = !action && !replacementReady
  byId('advance').textContent = replacementReady ? 'Submit sample replacement' : canReceive && replacementUsed ? 'Receive replacement response' : action
  byId('reset').hidden = step === 0
  byId('referees').hidden = step < 2
  byId('history').hidden = !events.length
  byId('replacement-controls').hidden = replacementUsed || step !== 4
  byId('progress').textContent = announcement
  byId('progress').hidden = !announcement
  byId('events').replaceChildren(...events.map(message => {
    const li = document.createElement('li')
    li.textContent = message
    return li
  }))
  laneKeys.forEach(renderLane)
}

function setLane(key, status, detail, attention = false) {
  Object.assign(lanes[key], { status, detail, attention })
}

function receive(key) {
  if (lanes[key].received) return
  lanes[key].received = true
  setLane(key, 'Ready for review', 'Open the response, then decide whether to accept it.')
  log(lanes[key].record.answers[0][1] + ' responded. Reminders for this request stopped.')
}

function advance() {
  if (lanes.exception.status === 'Replacement requested') {
    lanes.exception.record = samples.replacement
    setLane('exception', 'Awaiting reply', 'Verified business inbox. Replacement request sent automatically.')
    log('Candidate submitted a replacement. The verified business inbox was sent a request automatically.')
    step = 4
  } else {
    step++
    if (step === 1) log('Assessment pass received. One invitation for two referees was queued.')
    if (step === 2) {
      setLane('business', 'Sent automatically', 'Verified employer domain and deliverable shared HR inbox.')
      setLane('exception', 'Verification needed', 'A recruiter needs to independently verify this referee.', true)
      log('HR request sent automatically. Personal address held for verification.')
    }
    if (step === 3) {
      setLane('exception', 'Awaiting recruiter confirmation', 'Confirm the referee through an independently sourced employer contact.', true)
      log('Recruiter opened the exception for verification.')
    }
    if (step === 4) {
      setLane('exception', 'Awaiting reply', 'Independent verification recorded. Request released.')
      log('Recruiter recorded the verification and released the second request.')
    }
    if (step === 5) laneKeys.forEach(receive)
  }
  render()
  if (step === 5) {
    const pending = laneKeys.find(key => lanes[key].received && !lanes[key].accepted)
    if (pending) byId(pending + '-response').querySelector('summary').focus()
  }
}

function accept(key) {
  const lane = lanes[key]
  if (!lane.received || lane.accepted) return
  lane.accepted = true
  setLane(key, 'Accepted', 'Reviewed and accepted by Alex Reed.')
  log(`Alex Reed accepted the reference from ${lane.record.answers[0][1]}.`)
  render()
  const next = laneKeys.find(item => lanes[item].received && !lanes[item].accepted)
  if (next) byId(next + '-response').querySelector('summary').focus()
  else if (lanes.exception.status === 'Replacement requested') byId('advance').focus()
  else byId('reset').focus()
}

function replace(reason) {
  if (step !== 4 || replacementUsed || !Object.hasOwn(replacements, reason)) return
  replacementUsed = true
  setLane('exception', 'Replacement requested', replacements[reason] + '. The original chase has stopped.', true)
  receive('business')
  log(replacements[reason] + '. Candidate automatically asked for a replacement for the second referee.')
  step = 5
  render()
  byId('business-response').querySelector('summary').focus()
}

function reset() {
  step = 0
  replacementUsed = false
  events = []
  announcement = ''
  lanes = Object.fromEntries(laneKeys.map(key => [key, { record: samples[key], status: '', detail: '', accepted: false, received: false }]))
  for (const key of laneKeys) byId(key + '-response').open = false
  byId('history').open = false
  byId('replacement-controls').open = false
  render()
}

byId('advance').addEventListener('click', advance)
byId('reset').addEventListener('click', () => { reset(); byId('advance').focus() })
for (const key of laneKeys) byId(key + '-accept').addEventListener('click', () => accept(key))
for (const button of document.querySelectorAll('[data-replacement]')) {
  button.addEventListener('click', () => replace(button.dataset.replacement))
}
reset()
