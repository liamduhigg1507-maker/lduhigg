// Quote follow-ups: chase an unanswered quote on day 2, 7 and 14 after it was sent.
export const FOLLOWUP_DAYS = [2, 7, 14];

// Which follow-up (1, 2 or 3) is due for this quote right now? 0 means none.
export function dueFollowup(q, now = new Date()) {
  if (!q || q.status !== 'open' || !q.sent_at || !q.customer_email) return 0;
  const step = Number(q.followups_sent) || 0;
  if (step >= FOLLOWUP_DAYS.length) return 0;
  const days = (now.getTime() - new Date(q.sent_at).getTime()) / 86400000;
  return days >= FOLLOWUP_DAYS[step] ? step + 1 : 0;
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Plain, polite message in the tradie's name.
export function followupMessage(step, client, q, link) {
  const first = String(q.customer_name || '').trim().split(/\s+/)[0] || 'there';
  const sign = client.tradie_name + (client.phone ? '\n' + client.phone : '') + '\n' + client.business;
  const lead = [
    'Just checking in to see if you had a chance to look over the quote for ' + q.title + '.',
    'Following up on the quote for ' + q.title + '. Happy to answer any questions or adjust anything.',
    'Last note from me on the quote for ' + q.title + '. If you would still like to go ahead, just reply and I will get you booked in. If not, no worries at all.'
  ][step - 1];
  const subject = ['Checking in on your quote', 'Following up on your quote', 'Last note about your quote'][step - 1] + ' from ' + client.business;
  const text = 'Hi ' + first + ',\n\n' + lead + '\n\nYou can view it here: ' + link + '\n\nJust reply to this email.\n\n' + sign;
  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#17262b"><p>Hi ' + esc(first) + ',</p><p>' + esc(lead) + '</p><p><a href="' + esc(link) + '">View your quote ($' + Number(q.total).toFixed(2) + ' inc GST)</a></p><p>Just reply to this email.</p><p>' + esc(sign).replace(/\n/g, '<br>') + '</p></div>';
  return { subject, text, html };
}
