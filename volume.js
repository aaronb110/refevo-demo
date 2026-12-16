const owners = ['Alex Reed', 'Mia Jones', 'Lee Quinn', 'Avery Shah']
const roles = ['Event assistant', 'Kitchen assistant', 'Barista', 'Event waiter', 'Reception host']
const statuses = ['Needs review', 'Verification needed', 'Link expired', 'Overdue', 'Follow-up needed', 'Needs referee', 'Awaiting reply', 'Reviewed']
const nextAction = {
  'Needs review': 'Review the response', 'Verification needed': 'Verify the referee', 'Link expired': 'Arrange a replacement', Overdue: 'Chase the referee',
  'Follow-up needed': 'Follow up with the referee', 'Needs referee': 'Add referee details',
  'Awaiting reply': 'Wait for a response', Reviewed: 'Review complete',
}
const records = Array.from({ length: 3000 }, (_, i) => ({
  id: i, name: 'Sample candidate ' + String(i + 1).padStart(4, '0'),
  role: roles[i % roles.length], owner: owners[Math.floor(i / 7) % owners.length],
  status: statuses[i % statuses.length], reminded: false,
}))
const get = id => document.getElementById(id)
const selected = new Set()
const size = 25
let page = 1
let onPage = []
let search = ''
let owner = ''
let status = ''

if (location.hash && location.hash !== '#main') {
  const earlierSteps = ['#index', '#candidate', '#request', '#referee', '#received', '#review', '#reviewed']
  if (earlierSteps.includes(location.hash)) location.replace('walkthrough.html' + location.hash)
}

for (const name of owners) {
  get('owner').append(new Option(name))
  get('assignee').append(new Option(name))
}
for (const name of statuses) get('status').append(new Option(name))

function flash(message = '') {
  get('feedback').textContent = message
  get('feedback').hidden = !message
}

function updateSelection() {
  const all = get('select-page')
  all.disabled = onPage.length === 0
  all.checked = onPage.length > 0 && selected.size === onPage.length
  all.indeterminate = selected.size > 0 && !all.checked
  get('bulk-actions').hidden = selected.size === 0
  get('selected-count').textContent = selected.size + ' selected on this page'
  get('reassign').disabled = !get('assignee').value
  get('remind').disabled = !onPage.some(row => selected.has(row.id) && row.status === 'Overdue' && !row.reminded)
}

function render() {
  const base = records.filter(row => (!owner || row.owner === owner) &&
    [row.name, row.role, row.owner].some(value => value.toLowerCase().includes(search)))
  const matching = base.filter(row => !status || row.status === status)
    .sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status) || a.id - b.id)
  const max = Math.max(1, Math.ceil(matching.length / size))
  page = Math.min(page, max)
  const offset = (page - 1) * size
  onPage = matching.slice(offset, offset + size)
  const counts = Map.groupBy(base, row => row.status)
  get('workload-links').replaceChildren(...['', 'Needs review', 'Verification needed', 'Overdue', 'Link expired'].map(label => {
    const button = document.createElement('button')
    button.className = 'quiet'
    button.type = 'button'
    button.setAttribute('aria-pressed', String(label === status))
    const count = label ? counts.get(label)?.length ?? 0 : base.length
    button.textContent = count.toLocaleString('en-GB') + ' ' + (label || 'All statuses')
    button.addEventListener('click', () => {
      status = get('status').value = label
      changePage(1)
      const buttons = [...get('workload-links').querySelectorAll('button')]
      buttons.find(item => item.getAttribute('aria-pressed') === 'true')?.focus()
    })
    return button
  }))
  const from = matching.length ? offset + 1 : 0
  get('result-count').textContent = `${from}–${offset + onPage.length} of ${matching.length.toLocaleString('en-GB')} candidates`
  get('rows').innerHTML = onPage.map(row => `<tr role="row">
    <td role="cell" class="check-cell"><label class="row-check"><input type="checkbox" aria-label="Select ${row.name}" value="${row.id}"${selected.has(row.id) ? ' checked' : ''}></label></td>
    <th scope="row" role="rowheader"><span>${row.name}</span><div class="muted">${row.role}</div></th>
    <td role="cell" class="status-cell"><span class="status" data-status="${row.status}">${row.status}</span></td>
    <td role="cell" class="next-action">${row.reminded ? 'Reminder queued' : nextAction[row.status]}</td>
    <td role="cell" class="row-owner"><span class="mobile-owner">Owner </span>${row.owner}</td>
  </tr>`).join('')
  get('empty').hidden = onPage.length > 0
  get('previous').disabled = page === 1
  get('next').disabled = page === max
  get('pages').hidden = max === 1
  get('page-count').textContent = `Page ${page} of ${max}`
  updateSelection()
}

function changePage(number) {
  page = number
  selected.clear()
  flash()
  render()
}
function filterOwner(name) {
  get('owner').value = owner = name
  changePage(1)
}

get('filters').addEventListener('submit', event => {
  event.preventDefault()
  search = get('search').value.trim().toLowerCase()
  owner = get('owner').value
  status = get('status').value
  changePage(1)
})
get('mine').addEventListener('click', () => filterOwner(owners[0]))
get('team').addEventListener('click', () => filterOwner(''))
get('next').addEventListener('click', () => changePage(page + 1))
get('previous').addEventListener('click', () => changePage(page - 1))
get('assignee').addEventListener('change', updateSelection)
get('clear-selection').addEventListener('click', () => {
  selected.clear()
  render()
  get('select-page').focus()
})
get('rows').addEventListener('change', event => {
  if (!event.target.matches('input[type="checkbox"]')) return
  const id = Number(event.target.value)
  if (event.target.checked) selected.add(id)
  else selected.delete(id)
  updateSelection()
})
get('select-page').addEventListener('change', event => {
  selected.clear()
  if (event.target.checked) for (const row of onPage) selected.add(row.id)
  render()
})
get('reassign').addEventListener('click', () => {
  const assignee = get('assignee').value
  if (!selected.size || !assignee) return flash('Select candidates and choose a new owner.')
  const changed = onPage.filter(row => selected.has(row.id) && row.owner !== assignee)
  for (const row of changed) row.owner = assignee
  selected.clear()
  render()
  get('select-page').focus()
  flash(changed.length + ' candidates reassigned to ' + assignee + ' in this demo.')
})
get('remind').addEventListener('click', () => {
  if (!selected.size) return flash('Select candidates with overdue requests.')
  const due = onPage.filter(row => selected.has(row.id) && row.status === 'Overdue' && !row.reminded)
  for (const row of due) row.reminded = true
  selected.clear()
  render()
  get('select-page').focus()
  flash(due.length + ' simulated reminders queued. Already-queued and ineligible cases were skipped.')
})
render()
