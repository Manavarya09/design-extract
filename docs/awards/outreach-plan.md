# Awards outreach: plan and draft

For the owner. Nothing in this document has been sent, no addresses have been
collected, and the codebase has no sending code. This is a plan to decide on.

## The short version

Do not send mass cold email. Tell site owners in public, where the claim is
checkable and the recipient loses nothing by ignoring it, and write by hand to
a small number of people only when there is a real, personal reason. Start
with the 27 scored sites and widen only if the first round goes well.

## Why not mass cold email

- Law. Unsolicited commercial email to people who have not asked for it is
  restricted in the EU and UK (ePrivacy rules, PECR, and GDPR for any named
  person's address), in Canada (CASL, which needs consent first) and regulated
  in the US (CAN-SPAM: real sender, postal address, working opt-out). A list
  built by scraping addresses from websites is the weakest position in all of
  these. This is not legal advice; ask a lawyer before any bulk send.
- Deliverability. Gmail and Yahoo require SPF, DKIM, DMARC, one-click
  unsubscribe and a complaint rate under 0.3% from bulk senders. Cold lists
  fail that quickly, and the damage lands on designlang.app, which also sends
  sign-in and receipt mail.
- Reputation. "You are ranked, claim your spot" from a stranger reads like the
  pay-to-play award schemes this board is meant to be the opposite of.

## Channels, in order

1. On the site itself. Every site page already says "Do you run this site?"
   with the claim link. An owner who searches for their own name finds it.
   Cost: none. Volume: all sites.
2. Public tagging. One post per site, on the network where the company's own
   account is active (X, LinkedIn, Bluesky, Mastodon), tagging the company
   account and nobody's personal account. Lead with what the site does well
   and link its page. Volume: at most 3 posts a day and 10 a week, winners and
   the top of each kind first. Never tag the same site twice unless its score
   changed after a new reading. No replies under the company's own posts.
3. Their public front door. Where a company publishes a contact form, a
   press or design address, or an open-source repository with discussions,
   one short note there is fair. Use only an address the company itself
   publishes for contact. Do not guess addresses or look up employees.
4. One-to-one email, by hand. Only to people the owner already knows, or who
   have written to designlang first, or who signed in and ticked a box asking
   for news. Volume: under 20 a week, each written and sent by a person from a
   real mailbox, never from the transactional sending domain.

What is not in the plan: bought or scraped lists, automated sequences,
follow-up chasers, direct messages to individual designers, and any message
to a site that was refused a score (they have nothing to claim).

## Order of work

- Week 1: the six craft winners and the site of the week. One public post
  each. They have the best news, so they are the most likely to share it.
- Week 2: the leader of each kind and league that has three or more sites.
- Week 3 on: the rest of the board, ten a week, highest score first.
- Stop and review if two owners object, or if any post is reported.

Measure by hand: posts made, replies, claims started, claims verified,
removal requests. A fair first target is 3 to 5 verified claims from the
first 27 sites.

## Opt-out and removal

- Every message carries the removal link (designlang.app/takedown) and says
  that removal needs no account and no reason.
- Keep a do-not-contact list (host names only) from the first reply onward.
  A site on it is never tagged or written to again. A removal request also
  puts the host in `website/lib/awards/excluded.js` so it leaves the board at
  the next build.
- Answer every objection within two working days, and remove first, discuss
  after.
- For any email under channel 4: real sender name, a postal address, and a
  one-line "tell me and I will not write again" that is honoured at once.

## Draft: public post (channel 2)

Under 280 characters, so it fits everywhere.

    We read {site} in a real browser and measured its design: {score} of 100,
    ranked {rank} of {count}. Best at {strongest craft}. Every number links to
    its evidence. Owners can claim, hide or remove the page:
    designlang.app/awards/{host}

For a winner:

    {site} has the {award} of the sites we have measured so far: {craft score}
    of 100, from {one measurement}. The evidence and the method are public,
    and nobody can pay to rank. designlang.app/awards/{host}

## Draft: "claim your spot" message (channels 3 and 4), plain text

    Subject: {site} is ranked {rank} of {count} on the designlang awards

    Hello,

    I run designlang, a tool that reads a website in a real browser and
    measures its design: type, colour, spacing, motion, contrast and how
    generic it looks.

    We read {host} on {read date}. It scored {score} of 100 and is ranked
    {rank} of {count} sites. Its strongest craft is {strongest craft}
    ({craft score} of 100). The page shows every number and the measurement
    behind it:

    https://designlang.app/awards/{host}

    If you run the site, you can claim the page by adding a meta tag or a DNS
    record. That gives you a badge with your live rank, a certificate image,
    and a new reading when your design changes. It is free. Nobody can pay
    for a rank or a score, and claiming does not change yours.

    If you would rather not be listed, you can hide or remove the page after
    claiming it, or ask for removal without an account here:
    https://designlang.app/takedown

    This is the only message I will send about this. If you reply "no more",
    I will make sure nobody from designlang writes to you again.

    {name}
    designlang
    {postal address}

## Decisions for the owner

- Which networks to post from, and from which account.
- Whether to post about sites in the lower half of the board at all. A low
  rank is not good news; the kinder choice is to post only the top half and
  let the rest find their page.
- Whether a lawyer should review channel 3 and 4 before any message goes out.
- Who answers objections, and the address they come to.
