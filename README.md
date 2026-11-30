# Coy Discover

A standalone Discover tab for the Coy SDE intern assignment. Home shows the private crush list. Discover is a swipe deck: like or pass, match only when it is mutual, and never show a one-sided like.

## Part A — two features Coy should have

Coy is a double-blind crush app. You add someone you already know by phone or email. They get an anonymous heads-up, never your name. You both find out only if they add you too, at the same moment. If they do not, nobody is told no. The first three slots are free. More are a one-time purchase (₹49 / ₹129 / ₹199) or one free slot after three friends join through your invite link and add a crush. A verified email is the second way someone can match you. Removing a crush locks that slot for 30 days, and you cannot add that person again. Unmatched entries expire after 180 days. Paying never buys a hint.

These two features sit on that design. Coy’s promise is that you only deal with people you already know, and that a like stays sealed unless it is mutual.

### 1. Hold the phone number until both people ask for it

On a match, Coy shows the phone number or email the other person used, and a button to say hi on WhatsApp. The anonymous note and the secret-admirer chat are careful up to that moment. The match is the one step that hands over a real contact with no second confirmation.

Adding is also final. People add someone on a Tuesday and match weeks later, or they add both a number and an email “just in case.” The safety notes already say you should only add someone you would be happy to match with, because the match reveals the contact. That is a lot to decide at the moment of adding, and it is hard to take back: a classmate, an ex, or someone who manages you can now message you outside a chat Coy can block or report.

After “It’s a match,” keep both people in Coy’s chat, which already continues from the anonymous thread. Show a first name. Reveal the number or email only when that person opts in, and only build the WhatsApp link once both have. Until then the match is still mutual and still worth celebrating. It just does not dump a phone number onto someone else’s screen.

This is required because the double-blind is about not having to go first. Revealing a phone number is a bigger disclosure than revealing a first name, and it is the disclosure Coy cannot moderate. The unmatched state is well protected. The matched state should be just as deliberate.

### 2. A private slot ledger, next to the extra-slots screen

Three free slots, a 30-day lock if you remove someone, a 180-day expiry if they never match, and an invite rule that is easy to misread (“invite 3 friends” versus “3 friends must join and each add a crush”). Nothing on your own list shows which slot is a live crush, which is locked, and which date an entry will vanish. You also never see, privately, how close the invite earn-out is, in the same units as the price on the paywall.

That gap pushes a bad add. A full list is how people land on the extra-slots screen. The alternatives are to pay, or to spend a free slot on someone they are only curious about. Curious adds are what “adding is final” is there to stop, and each one sends a heads-up to a person who did not need one. Coy is right to refuse “see who likes you.” A full list with no private timeline makes that hint feel necessary anyway.

Give each entry, visible only to you: the day you added them, whether a heads-up was sent, the day the entry expires, and if you removed them, the day the lock ends. Do not show whether they opened anything, replied, or added you. On the extra-slots screen, state the invite in the same sentence as the price: “2 of 3 friends have joined and added a crush. One more and this slot is free.” Someone who can see that a slot frees itself on a known date can wait, instead of buying room or adding a fourth person they would not have added with an empty list.

## Part B — Discover

Mobile-first Next.js app. One assumed logged-in user. Swipes and matches are stored in `data/db.json` and survive a reload.

| Method | Path | Behaviour |
| --- | --- | --- |
| GET | `/feed` | Profiles this user has not swiped. Does not include who already liked them. |
| POST | `/swipe` | Body `{ "profileId", "direction": "like" \| "pass" }`. Returns `{ "match": true, "profile" }` or `{ "match": false }`. |
| GET | `/matches` | Mutual matches only. |

`POST /reset` clears the deck for another demo. It is not part of the product API.

A match is created only when this user likes a profile that had already liked them. Passing on someone who liked you does not match, and it does not tell you they liked you. A second swipe on the same profile is rejected. Feed order is stable, so a swiped profile cannot reappear later in the same pass.

### Run

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You land on Discover. Home has the same swipe deck, plus the crushes you added and any mutual matches. A swipe on either tab is saved, so the person does not come back on the other tab.

Drag a card left to pass and right to like. The buttons do the same thing, and so do the left and right arrow keys. The heart in the header opens Matches.

Photos are placeholder portraits saved under `public/photos` (from [randomuser.me](https://randomuser.me)). If a file is missing, the card shows initials. `npm run photos` downloads them again.

### Demo a match

32 profiles are seeded. Eight have already liked you: Kabir Menon (the second card), Sara Qureshi, Arjun Nair, Aditya Rao, Nikhil Gupta, Myra D'Souza, Rehan Malhotra, and Imran Shaikh. The app will not tell you this. Liking Kabir is the shortest way to see “It’s a match!”. Liking Meera, the first card, must not match.

When the deck is empty, **Reset demo** restores every profile and clears matches.
