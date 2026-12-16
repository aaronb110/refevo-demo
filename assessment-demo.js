const byId = id => document.getElementById(id)
const stages = [
  {
    status: 'Awaiting assessment result',
    title: 'Assessment result',
    detail: 'Start with a candidate who has completed the assessment day.',
    action: 'Simulate assessment pass',
  },
  {
    status: 'Waiting for referee details',
    title: 'Candidate receives one link',
    detail: 'A pass opens one reference case and queues one invitation for both referee details. Repeated assessment updates reuse the same case.',
    action: 'Submit sample referee details',
    event: 'Assessment pass received. Candidate invitation queued.',
  },
  {
    status: 'One request sent · One exception',
    title: 'Only the exception needs a recruiter',
    detail: 'The employer’s verified domain and deliverable HR inbox pass the checks. The personal address stays in the queue until the referee can be verified independently.',
    action: 'View sample verification',
    event: 'HR request sent automatically. Personal address held for verification.',
    business: ['Sent automatically', 'Business domain verified and mailbox deliverable. A shared HR address is eligible.'],
    exception: ['Verification needed', 'The candidate used a personal address. The request is held.'],
  },
  {
    status: 'One request sent · One exception',
    title: 'Verify the personal-address referee',
    detail: 'In this example, the recruiter calls the employer using its published switchboard and confirms that Casey supervised Taylor and uses this email for references.',
    action: 'Record check and release request',
    event: 'Recruiter opened the exception and checked the employer’s independently sourced contact.',
    business: ['Sent automatically', 'Waiting for the employer’s response.'],
    exception: ['Awaiting recruiter confirmation', 'Record the source and result of the independent check before sending.'],
  },
  {
    status: 'Both requests sent',
    title: 'Track both requests in one case',
    detail: 'Due reminders can be queued for unanswered requests. Responses stop reminders for that referee.',
    action: 'Receive two sample responses',
    event: 'Recruiter recorded the verification and released the second request.',
    business: ['Awaiting reply', 'The request was sent automatically.'],
    exception: ['Awaiting reply', 'The recruiter verified the referee and released the request.'],
  },
  {
    status: 'Two responses ready for review',
    title: 'Recruiter reviews both responses',
    detail: 'In this example, HR confirms Taylor’s dates of employment and Casey confirms supervising Taylor at events. The recruiter records the reference outcome.',
    action: 'Record reference review',
    event: 'Both responses received. Any outstanding reminders stopped.',
    business: ['Response received', 'HR confirmed the employment dates.'],
    exception: ['Response received', 'Casey confirmed the working relationship.'],
  },
  {
    status: 'Two references reviewed',
    title: 'Reference review complete',
    detail: 'The record shows what was checked and who reviewed it. The recruiter still decides whether Taylor can progress.',
    event: 'Recruiter accepted both references and recorded the review.',
    business: ['Reviewed', 'Accepted by the recruiter.'],
    exception: ['Reviewed', 'Accepted by the recruiter.'],
  },
]
let position = 0

const oldJourney = ['#index', '#candidate', '#request', '#referee', '#received', '#review', '#reviewed']
if (oldJourney.includes(location.hash)) location.replace('walkthrough.html' + location.hash)

function render(announce = false) {
  const stage = stages[position]
  byId('case-status').textContent = stage.status
  byId('case-status').dataset.status = position === stages.length - 1 ? 'Reviewed' : 'Awaiting reply'
  byId('action-title').textContent = stage.title
  byId('action-detail').textContent = stage.detail
  byId('referees').hidden = !stage.business
  if (stage.business) {
    byId('business-status').textContent = stage.business[0]
    byId('business-detail').textContent = stage.business[1]
    byId('exception-status').textContent = stage.exception[0]
    byId('exception-detail').textContent = stage.exception[1]
    byId('exception-status').dataset.status = position < 4 ? 'Overdue' : 'Reviewed'
  }
  byId('advance').hidden = !stage.action
  byId('advance').textContent = stage.action ?? ''
  byId('reset').hidden = position === 0
  byId('history').hidden = position === 0
  byId('events').replaceChildren(...stages.slice(1, position + 1).map(item => {
    const entry = document.createElement('li')
    entry.textContent = item.event
    return entry
  }))
  if (announce) {
    const status = byId('progress')
    status.hidden = position === 0
    status.textContent = stage.event ?? ''
    if (!stage.action) byId('reset').focus()
  }
}

byId('advance').addEventListener('click', () => {
  if (position >= stages.length - 1) return
  position++
  render(true)
})
byId('reset').addEventListener('click', () => {
  position = 0
  render(true)
  byId('advance').focus()
})
render()
