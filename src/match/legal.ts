import type { LegalDocument } from '@/data/legal';

/**
 * Match's own terms and privacy policy, as data, in the same shape as Deck's.
 *
 * **Everything here describes what Match actually does**, taken from the code:
 * what the profile, call, report, wallet and verification records hold, that
 * voice goes browser to browser between people but through our server to Google
 * on a call with an AI companion, that the selfie is deleted at the decision.
 * If a data flow or a price changes, this file changes with it.
 *
 * `{{double braces}}` mark details only the business can supply. They render
 * as loud markers and are counted at the top of the page.
 */

const PRIVACY_EFFECTIVE = '23 December 2026';
const TERMS_EFFECTIVE = '1 January 2027';

export const MATCH_PRIVACY: LegalDocument = {
  slug: 'privacy',
  eyebrow: 'Match · Privacy',
  title: 'Privacy policy',
  summary:
    'What Match keeps about you, what it never keeps, who can see what, and how to make us delete it.',
  effective: PRIVACY_EFFECTIVE,
  sections: [
    {
      title: 'Who we are',
      blocks: [
        {
          kind: 'p',
          text: 'Match (match.onedeck.africa) is a product of Deck, operated by Rangeway Limited (RC1792283), 12 Ayo Ogunbiyi Street, Surulere, Lagos. We decide how your data is used, so we are responsible for it under the Nigeria Data Protection Act 2023 and, where it applies, the GDPR.',
        },
        {
          kind: 'p',
          text: 'Questions, requests and complaints about your data go to support@onedeck.africa.',
        },
      ],
    },
    {
      title: 'The short version',
      blocks: [
        {
          kind: 'list',
          items: [
            'When you talk to a person, your voice is never recorded and we never hear it. It goes straight from your browser to theirs, or through a relay that can’t listen.',
            'When you talk to Temi, our AI, your voice goes through our server to Google, whose AI answers. We don’t record it. Google may keep what was said for up to 55 days to check for misuse.',
            'The person you talk to learns nothing about you except your voice, the Verified badge if you have it, and the zone you share if you have one in common.',
            'What you post in a zone can be read by anyone on Match, under a made-up name that isn’t linked to your handle.',
            'Your Match handle, X and Instagram usernames are shown to someone only if you both tap share after a call.',
            'Match runs no ads, no analytics and no tracking cookies, and we never sell your data.',
          ],
        },
      ],
    },
    {
      title: 'What we collect',
      blocks: [
        {
          kind: 'table',
          head: ['What', 'Why and when'],
          rows: [
            [
              'Your Google account id, verified email, name and picture',
              'When you sign in with Google. They are held in your Deck account so you can sign in again. Nobody on Match is ever shown them.',
            ],
            [
              'Your section (man or woman) and when you confirmed you’re 18 or over',
              'When you set up Match. We use your section to match you with the other one.',
            ],
            [
              'Your country',
              'Only if you choose one. We use it to match you with people in the same country first.',
            ],
            [
              'Your age, city and bio',
              'When you set up Match, and whenever you change them. Your age as you typed it and the date you typed it, so it can count up on its own; your city as you typed it; and the line you wrote about yourself. Nobody you talk to is shown them.',
            ],
            [
              'Your location',
              'Never. We don’t ask your device where you are, and we don’t work it out from your network address. The country and city are only what you choose and type.',
            ],
            [
              'Your X and Instagram usernames',
              'Only if you add them. They are shown only to people you both chose to share with.',
            ],
            [
              'Your Match handle',
              'Only if you choose one. It is shown only to people you both chose to share with, and lets them call you back on Match while it is open. It isn’t linked to your Deck username or GameID, and nobody can search for it.',
            ],
            [
              'Call records',
              'For every call with a person: who you were matched with, when, how long each of you waited, when the call started and ended, why it ended and who ended it, extra minutes, and who tapped share. Never the audio.',
            ],
            [
              'Calls with Temi, our AI',
              'For every call: when it started, how long it lasted, what you paid, how much of Google’s AI it used and why it ended, including if it ended because you said you’re under 18. Never the audio, and not the words once the call is over and its notes are written.',
            ],
            [
              'What Temi remembers',
              'After a call, a few short notes about you, such as what you like to be called, your interests and plans you mentioned, so she can pick up where you left off. You can read them and clear them in Match at any time.',
            ],
            [
              'Dates',
              'If you and a match both tap “Go on a date”: the call it came from, and the day, time, kind of place and place either of you suggests, who suggested it, and whether it was accepted or called off.',
            ],
            [
              'Notifications in Match',
              'What the bell shows you: dates, missed calls, gifts, replies to your zone posts and bonuses, each with when it happened, and how far you’ve read.',
            ],
            [
              'Email alerts',
              'Which alerts you have on, when you last opened Match, and when we last sent you the nightly reminder. Alerts go to your account’s email address.',
            ],
            [
              'Which privacy notice you’ve seen',
              'The version of this policy you joined under, or whose notice you last closed, so we tell you once about each change.',
            ],
            [
              'Call quality',
              'When a call ends, your browser reports how it sounded: whether it connected, whether it went through the relay, how much audio was lost or delayed, and your phone’s system and browser in broad terms (for example “iOS 17 · Safari”). We use it to find and fix calls that sound bad. Never the audio.',
            ],
            [
              'Zones',
              'The zones you join and when, what you post and reply there, which posts you tapped “I relate” on, and which posts you’ve opened, so we can show you what’s new. We also keep the zone a call came from.',
            ],
            [
              'Reports and blocks',
              'Who reported whom, the reason, any note, and what we decided. If it was about something said in a zone, we keep the words that were reported. The person reported is never told who reported them. People you report are blocked from being matched with you again.',
            ],
            ['Requests to change section', 'The note you send, if you ask us to move you.'],
            [
              'Ping settings',
              'If you turn on pings: the delivery address and keys your browser gives us for notifications, and when we last pinged you.',
            ],
            [
              'Match credit and purchases',
              'Your balance and a record of every top-up and every spend — extra minutes, AI calls, gifts, themed-night entries and Match+ — with its amount and date.',
            ],
            [
              'Gift cards',
              'If you buy one: what it holds, the names and note you put on it, its code, and when it was paid for. If you claim one: that you claimed it, and when. The buyer can see whether their card has been claimed, but not by whom.',
            ],
            ['Your verification selfie', 'Only if you apply for the Verified badge. See below.'],
          ],
        },
        {
          kind: 'note',
          text: 'Card and bank details never reach us. Top-ups are paid on the checkout page of Bachs, our payments provider; we receive a reference, the amount and whether it succeeded.',
        },
      ],
    },
    {
      title: 'Your voice, with people',
      blocks: [
        {
          kind: 'p',
          text: 'Calls connect your browser directly to the other person’s, encrypted, using the standard technology browsers use for video calls (WebRTC). Our server only passes the short messages that set the connection up. It never receives, hears or stores the audio, and neither does anyone at Deck. When the two networks can’t reach each other directly — common on mobile data — the encrypted audio passes through Cloudflare’s relay instead, which forwards it without being able to hear it and keeps none of it.',
        },
        {
          kind: 'p',
          text: 'When the connection is direct, each browser can see the other’s network (IP) address, which can show a rough location such as a city or an internet provider. You agree to this when you set up Match. To find a route between the two browsers, your browser also contacts public connection servers run by Cloudflare and Google, which see your IP address for that lookup.',
        },
      ],
    },
    {
      title: 'Your voice, with Temi',
      blocks: [
        {
          kind: 'p',
          text: 'Temi is an AI, not a person. For her to hear you and answer, your voice travels encrypted from your browser to our server, which passes it straight on to Google’s Gemini AI and passes her voice back. We don’t record the audio. During the call our server holds a written version of what was said, so she can follow a long conversation; when the call ends, Google’s AI turns it into the short notes above, and we delete it.',
        },
        {
          kind: 'p',
          text: 'Google receives your voice, the written version and Temi’s notes about you. We don’t send it your name, email, handle or anything else from your profile, though it will hear whatever you say. Google says it keeps what is sent and answered for up to 55 days, only to find and prevent misuse or where the law requires it, and that its authorised staff may review something its systems flag. Under the paid service we use, it doesn’t use your calls to train its general AI models.',
        },
        {
          kind: 'p',
          text: 'We ask the AI to leave sensitive things out of the notes, such as your health, money, religion, politics and sex life. It can make mistakes, so check the notes and clear them if something is there you don’t want kept. Please don’t tell Temi passwords, card details or other people’s secrets.',
        },
        {
          kind: 'note',
          text: 'Temi can’t get you help in an emergency, and nobody at Deck is listening. If you or someone else is in danger, call 112 in Nigeria, or your local emergency number.',
        },
      ],
    },
    {
      title: 'The Verified badge selfie',
      blocks: [
        {
          kind: 'list',
          items: [
            'You take one selfie making a pose Match picks, so we can tell it is a live photo of you.',
            'It is stored privately in our own database, not with an image host, and is seen only by the Deck staff who check it.',
            'It is deleted as soon as they approve or decline it. We keep only the decision and its date.',
            'If the person in the photo appears to be under 18, the account is removed from Match.',
          ],
        },
      ],
    },
    {
      title: 'Who can see what',
      blocks: [
        {
          kind: 'list',
          items: [
            'The person you talk to: your voice during the call, the Verified badge if you have it, your usernames only if you both share, and any gift you send them.',
            'The person you talk to, if you share a zone: that you’re both in it.',
            'Other Match users: what you post and reply in zones, under a made-up name that is different in every zone. Never your name, handle, age, city or anything else from your profile. Nobody is shown who tapped “I relate”, only how many did.',
            'The person you plan a date with: the plans you suggest and accept. Nobody else on Match.',
            'What Temi remembers: only you see it in Match. No one you talk to is shown it, or told that you call her.',
            'Deck staff: the records above, to run Match and handle reports, payments, verification and section requests.',
          ],
        },
      ],
    },
    {
      title: 'How we use it, and our legal basis',
      blocks: [
        {
          kind: 'table',
          head: ['Use', 'Legal basis'],
          rows: [
            [
              'Matching you, zones, running calls and opening hours, sharing usernames when you both agree',
              'To provide the service you signed up for',
            ],
            [
              'Credit, purchases and payment records',
              'To provide the service, and our legal duty to keep financial records',
            ],
            [
              'Reports, blocks, bans and keeping under-18s off Match',
              'Our legitimate interest, and yours, in keeping Match safe',
            ],
            [
              'Calls with Temi and the notes she keeps',
              'To provide the service, when you choose to call her. Clear the notes at any time.',
            ],
            ['Planning a date', 'To provide the service, when you both ask for it'],
            [
              'Email alerts',
              'Our legitimate interest in telling you about your dates, your missed calls and when Match opens. Turn each one off in Match or from the link in the email.',
            ],
            ['Pings', 'Your consent. Turn them off at any time.'],
            ['Your verification selfie', 'Your consent, given when you take it'],
            [
              'Daily counts of people online',
              'Our legitimate interest in running Match. These are totals with no one named.',
            ],
          ],
        },
      ],
    },
    {
      title: 'Providers who handle data for us',
      blocks: [
        {
          kind: 'table',
          head: ['Provider', 'What for'],
          rows: [
            ['MongoDB Atlas', 'The database Match’s records are stored in.'],
            ['Render', 'Runs the Match server.'],
            ['Vercel', 'Serves the Match website.'],
            [
              'Google',
              'Sign-in, public servers that help two browsers find each other, and the AI behind Temi: it receives your voice when you call her, and the words of the call to write her notes.',
            ],
            [
              'Brevo',
              'Sends email alerts. It receives your email address and what the email says.',
            ],
            [
              'Cloudflare',
              'Public servers that help two browsers find each other, and a relay that carries a call’s audio when the two networks can’t connect directly. The audio stays encrypted and is never stored.',
            ],
            ['Bachs', 'Top-up and gift card payments.'],
            [
              'Reloadly',
              'Supplies other brands’ gift cards. When you buy one we send Reloadly the card, the amount and an order reference — not your name, email or anything else about you.',
            ],
            [
              'Your browser’s notification service (Google, Apple or Mozilla)',
              'Delivers pings, if you turn them on. A ping says only that someone is on Match.',
            ],
          ],
        },
        {
          kind: 'p',
          text: 'Some of these providers process data outside Nigeria. Where they do, we rely on their contractual safeguards for international transfers.',
        },
      ],
    },
    {
      title: 'How long we keep it',
      blocks: [
        {
          kind: 'list',
          items: [
            'Your Match profile, credit balance and usernames: until you ask us to delete your account.',
            'Zone posts and replies: until you delete them, or ask us to delete your account. Deleting a post deletes its replies too.',
            'Call records: 12 months.',
            'Records of calls with Temi: until you ask us to delete your account.',
            'What Temi remembers: until you clear it, or ask us to delete your account. The words of a call: deleted once her notes are written, usually within a few minutes.',
            'What Google receives on a call with Temi: up to 55 days, kept by Google.',
            'Date plans: until you ask us to delete your account.',
            'Notifications in Match: 30 days.',
            'Reports and bans: 2 years, so a banned person cannot simply come back.',
            'Purchase and top-up records: 5 years.',
            'Your verification selfie: deleted at the decision, usually within a day.',
            'Ping delivery details: until you turn pings off, sign out of that browser, or the browser withdraws them.',
          ],
        },
      ],
    },
    {
      title: 'On your device',
      blocks: [
        {
          kind: 'p',
          text: 'Match keeps a few things in your browser’s storage: your sign-in, so you stay signed in; whether you turned the music off or folded your Usage card; and the code from a gift card or invite link you opened, until it’s used. It sets no cookies of its own. Signing in with Google uses one short-lived Deck cookie to check that the sign-in came back to the browser that started it, and deletes it straight away.',
        },
      ],
    },
    {
      title: 'Your rights',
      blocks: [
        {
          kind: 'p',
          text: 'You can ask us for a copy of your data, to correct it, to delete it, to stop using it for a purpose, or to send it to you in a portable form. You can withdraw consent at any time — turn pings off, or ask us to delete a selfie that has not been checked yet. Write to support@onedeck.africa; we reply within 30 days.',
        },
        {
          kind: 'p',
          text: 'If you are unhappy with how we handled your data, you can complain to the Nigeria Data Protection Commission (ndpc.gov.ng), or to the data protection authority where you live.',
        },
      ],
    },
    {
      title: 'Age',
      blocks: [
        {
          kind: 'p',
          text: 'Match is for people 18 and over. If we learn that someone under 18 is using it, we remove their account from Match. If someone tells Temi they are under 18, the call ends and that account can’t call her again.',
        },
      ],
    },
    {
      title: 'Changes',
      blocks: [
        {
          kind: 'p',
          text: 'If we change this policy we update the date at the top, and tell you in Match before a change that affects how your data is used takes effect.',
        },
      ],
    },
  ],
};

export const MATCH_TERMS: LegalDocument = {
  slug: 'terms',
  eyebrow: 'Match · Terms',
  title: 'Terms of use',
  summary:
    'The rules for using Match, what you pay for, and what we are and are not responsible for.',
  effective: TERMS_EFFECTIVE,
  sections: [
    {
      title: 'About these terms',
      blocks: [
        {
          kind: 'p',
          text: 'Match is a product of Deck, operated by Rangeway Limited. By using Match you agree to these terms and to Deck’s terms of service (onedeck.africa/terms). Where the two disagree about Match, these terms apply.',
        },
      ],
    },
    {
      title: 'Who can use Match',
      blocks: [
        {
          kind: 'list',
          items: [
            'You must be 18 or older.',
            'One Match account per person, signed in with your own Google account.',
            'Choose your section honestly. Men are matched with women and women with men. You can’t switch it yourself; if you chose wrong, ask us and we’ll change it if it’s right.',
          ],
        },
      ],
    },
    {
      title: 'How Match works',
      blocks: [
        {
          kind: 'p',
          text: 'Match opens every night for set hours, Lagos time, shown on the site. You’re matched with someone online for a two-minute voice call. If you both want to keep in touch, you can each share your X or Instagram username; they are shown only if you both share. We can’t promise there will always be someone to match you with, and some networks don’t allow direct browser calls.',
        },
      ],
    },
    {
      title: 'Rules for calls',
      blocks: [
        { kind: 'p', text: 'Don’t:' },
        {
          kind: 'list',
          items: [
            'be abusive, threatening, hateful or harassing',
            'say or do anything sexually explicit, or pressure anyone for it',
            'ask for money, sell anything, or run any scam',
            'record a call, or let anyone else listen, without the other person’s agreement',
            'pretend to be someone else, or share another person’s username as your own',
            'use Match if you’re under 18, or help anyone under 18 to use it',
          ],
        },
        {
          kind: 'p',
          text: 'Reporting someone ends the call and blocks them from being matched with you again. If several people report you, your account is paused for a week. We can pause or remove any account that breaks these rules.',
        },
      ],
    },
    {
      title: 'Calls with Temi, our AI',
      blocks: [
        {
          kind: 'p',
          text: 'Temi is a computer-made voice and character you can call at any hour, for company and light conversation. She is an AI, not a person: she can’t meet you, and what she says about herself is part of the character. Please remember that:',
        },
        {
          kind: 'list',
          items: [
            'AI makes mistakes. Temi can mishear you, get facts wrong or forget things, so don’t rely on what she says.',
            'She doesn’t give medical, legal or financial advice, and isn’t a counsellor or an emergency service. If you or someone else is in danger, call 112 in Nigeria, or your local emergency number.',
            'You can call her for up to an hour in any 24 hours. We may change that limit, or change or stop Temi, at any time.',
            'Your voice goes to Google, whose AI answers. Our privacy policy explains what is kept, and by whom.',
          ],
        },
        { kind: 'p', text: 'Don’t:' },
        {
          kind: 'list',
          items: [
            'call her if you’re under 18. If you tell her you are, the call ends and your account can’t call her again; if that was a mistake, write to support@onedeck.africa',
            'try to get sexually explicit, hateful, dangerous or illegal content from her',
            'try to get around her safety rules, or call her with a script or bot',
            'share recordings of her as if she were a real person',
          ],
        },
        {
          kind: 'p',
          text: 'If you break these rules we can stop your calls with Temi, or pause or remove your account.',
        },
      ],
    },
    {
      title: 'Rules for zones',
      blocks: [
        {
          kind: 'p',
          text: 'The rules for calls apply to what you post too. In a zone, also don’t:',
        },
        {
          kind: 'list',
          items: [
            'post phone numbers, links or usernames, yours or anyone else’s',
            'say who someone is, or repeat what they told you on a call',
            'advertise, or post the same thing again and again',
          ],
        },
        {
          kind: 'p',
          text: 'Reporting a post or reply hides everything from that person for you, and blocks them from being matched with you. If several people report it, it is hidden from everyone until we’ve looked at it. We can remove any post.',
        },
      ],
    },
    {
      title: 'After a call',
      blocks: [
        {
          kind: 'p',
          text: 'Once you have shared Match handles, either of you can call the other back while Match is open; the other can decline, and blocking or reporting stops it for good. Once X or Instagram usernames are shared, what happens there is between you and the other person, under those platforms’ own rules. Take care when meeting someone in person: meet in a public place and tell a friend where you’ll be.',
        },
      ],
    },
    {
      title: 'Match credit',
      blocks: [
        {
          kind: 'list',
          items: [
            'Match credit is prepaid, in naira, and can only be spent on Match. It is not money, can’t be transferred to anyone else, and doesn’t expire.',
            'You buy credit through Deck’s checkout, provided by Bachs. Credit is added once the payment is confirmed.',
            'Credit isn’t refundable as cash, except where the law requires it or these terms say so.',
            'If we remove your account for breaking these terms, any credit left on it is not refunded.',
          ],
        },
      ],
    },
    {
      title: 'What credit pays for',
      blocks: [
        {
          kind: 'p',
          text: 'Prices are always shown before you pay. Today they are:',
        },
        {
          kind: 'table',
          head: ['Feature', 'How it works'],
          rows: [
            [
              'Extra time',
              'Every call has a free minute, and either of you can add one more free minute for both. After that, whoever taps Keep talking pays to carry the call on for both of you: by the second at ₦1 (about ₦60 a minute), or by the minute at ₦50 — you choose which in the lobby. Per second, time is bought ten seconds ahead and any unused seconds come back when the call ends; a minute paid for is kept even if the call ends early. If you both tap, each of you pays your own. With Match+ your extra time is free.',
            ],
            [
              'Calls with Temi, our AI',
              '₦1 a second (₦60 a minute), from the moment she’s connected, including quiet moments. You need at least ₦60 of credit to start. Time is bought ten seconds ahead, and unused whole seconds come back as credit when the call ends, however it ends. The call ends when your credit runs out. A call that never connects costs nothing. Match+ doesn’t include these calls.',
            ],
            [
              'Gifts',
              'A rose (₦200) or a drink (₦500), sent after you’ve both shared usernames. A gift is a note shown to the other person, not a real item, and can’t be refunded once sent.',
            ],
            [
              'Themed nights',
              'Some nights have a theme and an entry price, which lets you be matched that night only. Entry is for the whole night and isn’t refunded if you don’t get matched.',
            ],
            [
              'Verified badge',
              'Free. A person at Deck checks one selfie; if it’s declined you can try again. The badge means a person matched the photo to a live pose — it is not an identity or background check.',
            ],
            [
              'Match+',
              '₦1,500 for 30 days: free extra time, talking until midnight, and pings whenever someone’s free. It doesn’t renew by itself; buying it again adds 30 days.',
            ],
          ],
        },
      ],
    },
    {
      title: 'Gift cards',
      blocks: [
        {
          kind: 'list',
          items: [
            'A Match gift card holds Match credit or days of Match+, behind a one-time code. You pay for it through Deck’s checkout, provided by Bachs.',
            'A card can be claimed once, by anyone who has its code, for 12 months from when it was paid for. Keep the code private and send it only to the person it is for — we can’t replace a code someone else claimed.',
            'Claimed credit becomes ordinary Match credit and follows the rules above. Claimed Match+ days are added on to any Match+ you already have.',
            'Gift cards aren’t refundable as cash and can’t be exchanged for money. An unclaimed card that was paid for by mistake can be cancelled and refunded — write to support@onedeck.africa.',
            'Cards Deck gives away, for a sponsor or a promotion, follow the same rules.',
          ],
        },
      ],
    },
    {
      title: 'Other brands’ gift cards',
      blocks: [
        {
          kind: 'list',
          items: [
            'Match also sells other companies’ gift cards — food, shopping and more — supplied through Reloadly, a gift card wholesaler. Deck sells them; the brand issues them.',
            'You pay through Deck’s checkout. Once your payment is confirmed we buy the card and show its code in Match, usually within moments. If the brand can’t issue it, we keep trying, and if it still can’t be issued we refund you — as Match credit, or to your card if you ask.',
            'Once a code has been shown it can’t be returned or refunded: anyone holding it can use it, so keep it private.',
            'The brand’s own terms decide how and where the card can be used, and when it expires. Questions about using a card go to that brand; questions about buying it come to us.',
          ],
        },
      ],
    },
    {
      title: 'Sponsored nights',
      blocks: [
        {
          kind: 'p',
          text: 'Some nights are presented by a sponsor, whose name appears in Match. Sponsors receive no information about you.',
        },
      ],
    },
    {
      title: 'Responsibility',
      blocks: [
        {
          kind: 'p',
          text: 'Match is provided as it is. We don’t check who people are, beyond the Verified badge, and we aren’t responsible for what other people say on calls or do afterwards. Temi’s words are generated by AI and aren’t Deck’s views or advice. As far as the law allows, our total liability to you for anything to do with Match is limited to ₦50,000. Nothing in these terms limits liability that the law does not allow us to limit.',
        },
      ],
    },
    {
      title: 'Ending your account',
      blocks: [
        {
          kind: 'p',
          text: 'You can stop using Match at any time and ask us to delete your account at support@onedeck.africa. We can change or close Match; if we close it, we’ll give notice in Match first.',
        },
      ],
    },
    {
      title: 'Law',
      blocks: [
        {
          kind: 'p',
          text: 'These terms are governed by the laws of the Federal Republic of Nigeria, and disputes are settled by the Nigerian courts.',
        },
      ],
    },
    {
      title: 'Contact',
      blocks: [
        {
          kind: 'p',
          text: 'Questions about Match: support@onedeck.africa.',
        },
      ],
    },
  ],
};
