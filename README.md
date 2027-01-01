# আইন জানি · Ain Jani

**A free site for people in Bangladesh: say what happened in everyday Bangla, and see which sections of the law may apply, the maximum punishment and what to do now.**

[**Open the site**](https://ain-jani.vercel.app) · [Case study](https://mahamudul-hasan-ratul.vercel.app/work/ain-jani) · [কেস স্টাডি, বাংলায়](https://mahamudul-hasan-ratul.vercel.app/bn/work/ain-jani) · [Made by Mahamudul Hasan Ratul](https://mahamudul-hasan-ratul.vercel.app)

[![The home page asks "What happened?" in Bangla, with a notebook page to write on and a large section number beside it](docs/case-study/desktop-1-home.jpg)](https://ain-jani.vercel.app)

> **No lawyer has checked the texts yet.** They were written from the official laws, and every one carries a draft stamp on the site. This is information, not legal advice.

## বাংলায়

"আইন জানি" একটা ফ্রি সাইট। কী হয়েছে নিজের ভাষায় লিখলে দেখায় কোন ধারা লাগতে পারে, সর্বোচ্চ সাজা কী, আর এখন কী করবেন। হাতে এজাহার, সমন বা নোটিশ থাকলে সেটাও বুঝিয়ে দেয়। নাম, ফোন নম্বর বা লগইন লাগে না, আর লেখাটা ফোনেই থাকে। লেখাগুলো এখনো কোনো উকিল দেখেননি। [সাইটটা খুলুন](https://ain-jani.vercel.app)।

## What you can do there

| Page | What it does |
|---|---|
| [Start](https://ain-jani.vercel.app/) | Write what happened, or pick one of 46 kinds of incident. It asks what is missing, then shows the sections and the next steps. There are separate ways in for people who are accused and for people facing the police. |
| [Court papers](https://ain-jani.vercel.app/kagoj) | Paste text from an FIR, summons, charge sheet or notice. It picks out the sections, explains the court words, finds the dates and marks where the case stands on a path of 9 stages. |
| [Police](https://ain-jani.vercel.app/police) | Short cards for a roadside stop, an arrest, a call to the station or a search, and a counter for the 24-hour limit on custody. |
| [Practice with the police](https://ain-jani.vercel.app/police/mohora) | 5 scenes. Pick a reply and see at once whether it calmed things or made them worse. |
| [Find a section](https://ain-jani.vercel.app/ain) | Search 248 sections and rights from 35 laws by number, by word or by what happened. |
| [Letters](https://ain-jani.vercel.app/gd) | 18 letters ready to fill in, from a police complaint to a claim for unpaid wages. |
| [Deadlines](https://ain-jani.vercel.app/somoy) | The last day to complain, reply or appeal, worked out from a date. |
| [True or false](https://ain-jani.vercel.app/jano) | 29 common beliefs about the law, as cards to share. |
| [Whose sentence is longer?](https://ain-jani.vercel.app/jano/saja) | A guessing game between two offences. |

<table>
  <tr>
    <td><a href="https://ain-jani.vercel.app/kagoj"><img src="docs/case-study/phone-7-paper.jpg" width="240" alt="A summons typed into the notebook page, with five section numbers highlighted"></a></td>
    <td><a href="https://ain-jani.vercel.app/kagoj"><img src="docs/case-study/phone-9-case-path.jpg" width="240" alt="The path of a case, with the summons stage marked"></a></td>
    <td><a href="https://ain-jani.vercel.app/police/mohora"><img src="docs/case-study/phone-10-practice.jpg" width="240" alt="A practice talk with a traffic sergeant, where a bribe has made things worse"></a></td>
  </tr>
  <tr>
    <td align="center">Court papers</td>
    <td align="center">Where the case stands</td>
    <td align="center">Practice with the police</td>
  </tr>
  <tr>
    <td><a href="https://ain-jani.vercel.app/gd"><img src="docs/case-study/phone-4-letter.jpg" width="240" alt="A sentence about a bribe at the passport office, matched to a complaint letter"></a></td>
    <td><a href="https://ain-jani.vercel.app/jano/saja"><img src="docs/case-study/phone-11-game.jpg" width="240" alt="Theft and cheating compared on a scale of prison years"></a></td>
    <td><a href="https://ain-jani.vercel.app/ain/pc-323"><img src="docs/case-study/phone-12-share-card.jpg" width="240" alt="Section 323 as a picture to share"></a></td>
  </tr>
  <tr>
    <td align="center">Letters</td>
    <td align="center">Whose sentence is longer?</td>
    <td align="center">A section as a picture</td>
  </tr>
</table>

More pictures are in [docs/case-study](docs/case-study).

## How it works

- **Rules choose the section, not AI.** Each kind of incident in [content/topics](content/topics) has questions and written rules, and [lib/rules.ts](lib/rules.ts) applies them. Every result can be traced back to the answers that led to it.
- **It reads Bangla as people type it.** [lib/story.ts](lib/story.ts) and [lib/search.ts](lib/search.ts) cope with spelling mistakes, local forms and Bangla in English letters. "No blood came out" does not count as blood.
- **It knows a section number from a case number.** An FIR is full of numbers. [lib/paper.ts](lib/paper.ts) looks at the words around each one to decide whether it is a section and which law it belongs to. If the site doesn't know that law, it says so.
- **AI is optional and off on the live site.** With an [OpenRouter](https://openrouter.ai/) key, [Gemma](https://openrouter.ai/google/gemma-4-26b-a4b-it) can pick the kind of incident and fill in answers from messy writing ([lib/ai.ts](lib/ai.ts)). The rules still choose the section.
- **A lawyer can review every text.** They approve or reject each one at `/review`. Changing a text cancels its approval.

### Privacy

Nobody's story is stored. The matching runs in the browser, and the text is not put in the address, in browser storage or in the database, which has no table for it. Answers live only in the open tab ([lib/memory.ts](lib/memory.ts)). A button on every page wipes them and leaves the site.

If you turn the AI step on, the text goes through the server to OpenRouter. Before real people use it that way, set `OPENROUTER_MODEL=google/gemma-4-26b-a4b-it` and `OPENROUTER_ZDR=true`.

After one visit, the nine main pages also open without internet ([public/sw.js](public/sw.js)). Pages for single sections are never saved, so the phone keeps no trace of which ones someone read.

## Run it yourself

You need [Node.js](https://nodejs.org/) 22.6 or newer and [PostgreSQL](https://www.postgresql.org/) (made with version 17).

```bash
git clone https://github.com/Artreeus/Ain_jani.git
cd Ain_jani
npm ci
cp .env.example .env.local
```

Then set these in `.env.local`:

| Setting | Value |
|---|---|
| `DATABASE_URL` | Your PostgreSQL address. The database itself is created for you if it doesn't exist. |
| `NEXTAUTH_SECRET` | Any long random text. |
| `SHOW_DRAFTS` | `true`. Otherwise only texts a lawyer has approved appear, and a new copy has none. |
| `REVIEWER_EMAIL`, `REVIEWER_NAME`, `REVIEWER_PASSWORD` | Only if you want to sign in to `/review`. |
| `OPENROUTER_API_KEY` | Only for the AI step. [Get a key](https://openrouter.ai/settings/keys). |

```bash
npm run db:seed
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm test` | Checks the rules, the story and paper readers, search, letters, deadlines and the AI filter |
| `npm run typecheck` | Checks the types |
| `npm run db:seed` | Loads `content/` into the database. Run it after every change there. |
| `npm run build` | Production build. The database has to be running, because the pages are made at this point. |
| `npm run db:start`, `npm run db:stop` | Starts and stops a PostgreSQL kept inside the project, in `.pgdata` on port 5433. Create it once with `initdb -D .pgdata`. Set `PGBIN` if PostgreSQL is not in `C:/Program Files/PostgreSQL/17/bin`. |
| `npm run eval:ai` | Measures how well the model reads Bangla, on invented stories. Needs a key and sends about 70 requests. |

## Where the texts are

Everything the site says about the law is in [content](content), as JSON.

| File | What is in it |
|---|---|
| [sections](content/sections) | Sections and rights, each with its source and what is uncertain about it. `procedure` holds arrest, bail and settlement, `max` is for the punishment scale, and `deadlines` also appear on the deadlines page. Leave out what you don't know, and the site says it is still to be checked. |
| [topics](content/topics) | One file per kind of incident: questions, which answer leads to which section, what to do and what proof to keep. |
| [papers.json](content/papers.json), [terms.json](content/terms.json), [stages.json](content/stages.json) | Kinds of court paper, court words and the stages of a case. |
| [drills.json](content/drills.json) | The practice scenes. `good` is 2 for a good reply, 1 for an acceptable one and 0 for one that makes things worse. |
| [cards.json](content/cards.json), [facts.json](content/facts.json) | Police cards, and true or false. |

Stories are matched with the `keywords` of a topic and the `words` of an answer:

| Written as | Means |
|---|---|
| `হাড় + ভাঙ` | Both have to be in the same sentence |
| `~` at the start | A weak hint |
| `#10-15` | An age |
| A space at the end | The whole word only |

When you change these, add an example to [tests/story.test.ts](tests/story.test.ts). For a new kind of paper, add one to [tests/paper.test.ts](tests/paper.test.ts), without real names or addresses.

## Putting it live

The site runs on [Vercel](https://vercel.com/) in Singapore, with a free [Neon](https://neon.com/) database. Pushing to GitHub does not update it.

If `content/` changed, load it into Neon first:

```bash
vercel env pull .env.neon --environment production
node --env-file=.env.neon --experimental-strip-types scripts/seed.ts
```

Delete `.env.neon` afterwards, because it holds the database password. Then:

```bash
vercel deploy --prod
```

## Still to check

- A lawyer has to review the texts. After that, set `SHOW_DRAFTS=false`.
- 34 of the 193 offences still miss a detail about arrest, bail or settling out of court, most of them in the Road Transport Act.
- The laws were compared with the amendments published up to November 2026. Later ones need a new check.
- Which row of the narcotics schedule covers yaba and heroin comes from a news report, not the schedule itself (`narc-36`). The full list of districts where mediation comes before a case was not found (`la-21kha`).
- The 20 and 30 working days in the letter asking for information come from the original law. Whether the 2026 amendment changed them is not confirmed.
- Bail and settlement for sections 189, 212, 424 and 440 were taken from the text of the PDF and not compared with the printed page.
- The helpline numbers on the site have not been tested by calling them.
- It has not been tried on a real phone, and nobody has heard the read-aloud button on one.

## Sources

The laws come from the official [Bangladesh Code](http://old.bdlaws.minlaw.gov.bd/) and from gazettes published by the [Legislative and Parliamentary Affairs Division](https://legislativediv.gov.bd/). Letters for a police diary point to the [online GD site](https://gd.police.gov.bd) of Bangladesh Police.

<details>
<summary><b>All 35 laws, with links to the official texts</b></summary>

The English names are for orientation. The Bangla names are the ones the site uses.

| Law | In English | Sections here | Source |
|---|---|---|---|
| দণ্ডবিধি, ১৮৬০ | Penal Code, 1860 | 114 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-11-30-13-16-59-18.-Penal-code.pdf) |
| ফৌজদারি কার্যবিধি, ১৮৯৮ | Code of Criminal Procedure, 1898 | 29 | [Official PDF, part 2](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeactpart/2021-11-23-13-52-22-41_2_The_Code_of_Criminal_Procedure-Sayed-2.pdf), [part 3](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeactpart/2021-11-23-13-52-49-41_3_The_Code_of_Criminal_Procedure-Sayed-3.pdf), [2026 amendment](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/3/96fb688a-d73b-48b0-8d0a-bd7901510b65.pdf) |
| সড়ক পরিবহন আইন, ২০১৮ | Road Transport Act, 2018 | 13 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-11-19-14-39-45-15.-Act-No-47--of-2018.pdf) |
| নারী ও শিশু নির্যাতন দমন আইন, ২০০০ | Women and Children Repression Prevention Act, 2000 | 12 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-22-12-38-47-126.--Nari-o-Shishu,-2000_2003_final.pdf), [2026 amendment](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/3/add1fad0-9b51-4757-a290-2b6f49c5a314.pdf) |
| ভোক্তা-অধিকার সংরক্ষণ আইন, ২০০৯ | Consumer Rights Protection Act, 2009 | 9 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-22-15-13-12-253.-Law-No.-26-of-2009.pdf) |
| বাংলাদেশ শ্রম আইন, ২০০৬ | Bangladesh Labour Act, 2006 | 7 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-22-14-41-33-235%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE%E0%A6%A6%E0%A7%87%E0%A6%B6-%E0%A6%B6%E0%A7%8D%E0%A6%B0%E0%A6%AE-%E0%A6%86%E0%A6%87%E0%A6%A8,2006-%E0%A6%AA%E0%A6%BF%E0%A6%A1%E0%A6%BF%E0%A6%8F%E0%A6%AB-1.8.23.pdf), [2026 amendment](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/3/69c04ff8-bcda-4fef-b425-d1a56d4962c1.pdf) |
| বাড়ি ভাড়া নিয়ন্ত্রণ আইন, ১৯৯১ | House Rent Control Act, 1991 | 4 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-22-10-19-16-42.-Act-No.-3-of-1991_.pdf) |
| বৈদেশিক কর্মসংস্থান ও অভিবাসী আইন, ২০১৩ | Overseas Employment and Migrants Act, 2013 | 4 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-31-10-19-02-362.-Law-No.48-of-2013.pdf) |
| সাইবার সুরক্ষা আইন, ২০২৬ | Cyber Protection Act, 2026 | 4 | [Gazette](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/3/3053511e-ce4e-4a64-af87-fbb3bc0a4dbb.pdf) |
| ভূমি অপরাধ প্রতিরোধ ও প্রতিকার আইন, ২০২৩ | Land Crimes Prevention and Remedy Act, 2023 | 4 | [Gazette](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2024/12/c93365b58f344462a76b812b5fa1841e.pdf) |
| পর্নোগ্রাফি নিয়ন্ত্রণ আইন, ২০১২ | Pornography Control Act, 2012 | 4 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-29-13-41-43-320.-Law-No.-09-of-2012.pdf) |
| মুসলিম পারিবারিক আইন অধ্যাদেশ, ১৯৬১ | Muslim Family Laws Ordinance, 1961 | 3 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-12-14-10-00-49-335.-THE-MUSLIM-FAMILY-LAWS-ORDINANCE,-1961-1986_final-24.12.2.pdf) |
| বিস্ফোরক দ্রব্য আইন, ১৯০৮ | Explosive Substances Act, 1908 | 3 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-12-03-13-53-18-94.-The-Explosive-Substances-Act,-1908.pdf) |
| বিশেষ ক্ষমতা আইন, ১৯৭৪ | Special Powers Act, 1974 | 3 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-12-24-09-29-01-490.--Special-Powers-Act,-1974.pdf) |
| মানব পাচার ও অভিবাসী চোরাচালান প্রতিরোধ ও দমন আইন, ২০২৬ | Human Trafficking and Migrant Smuggling Prevention and Suppression Act, 2026 | 3 | [Gazette](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/3/8bae0173-5a8b-4dbb-9ef8-95754263405a.pdf) |
| বাল্যবিবাহ নিরোধ আইন, ২০১৭ | Child Marriage Restraint Act, 2017 | 3 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-02-04-11-28-00-10.-Act-No-6-of-2017.pdf) |
| শিশু আইন, ২০১৩ | Children Act, 2013 | 3 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-31-09-11-47-349.-Law-No.-24-of-2013-%28369-420%29.pdf) |
| পিতা-মাতার ভরণ-পোষণ আইন, ২০১৩ | Maintenance of Parents Act, 2013 | 2 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-31-10-04-17-363.-Law-No.49-of-2013.pdf) |
| নির্যাতন ও হেফাজতে মৃত্যু (নিবারণ) আইন, ২০১৩ | Torture and Custodial Death (Prevention) Act, 2013 | 2 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-31-10-05-20-364.-Law-No.50-of-2013.pdf) |
| বাংলাদেশ টেলিযোগাযোগ নিয়ন্ত্রণ আইন, ২০০১ | Bangladesh Telecommunication Regulation Act, 2001 | 2 | [2026 amendment](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/3/b5c7e425-d3ab-48cc-829d-dfb9d34938f7.pdf) |
| মাদকদ্রব্য নিয়ন্ত্রণ আইন, ২০১৮ | Narcotics Control Act, 2018 | 2 | [Official text (2024 archive)](https://web.archive.org/web/2024/http://bdlaws.minlaw.gov.bd/act-print-1276.html), [2026 amendment](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/6/86435cda-9bae-4ce6-b17c-71134e05cf21.pdf) |
| প্রাণিকল্যাণ আইন, ২০১৯ | Animal Welfare Act, 2019 | 2 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-11-22-11-03-35-2.-Act-No-12-of-2019.pdf) |
| অস্ত্র আইন, ১৮৭৮ | Arms Act, 1878 | 2 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-12-03-11-08-55-45.-The-Arms-Act,-1878.pdf) |
| যৌতুক নিরোধ আইন, ২০১৮ | Dowry Prohibition Act, 2018 | 2 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-11-19-14-35-35-9.-Act-No-39--of-2018-%28page-151-154%29-check.pdf) |
| এসিড অপরাধ দমন আইন, ২০০২ | Acid Offences Prevention Act, 2002 | 2 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-22-13-10-46-170.-Act-No.-2-of-2002.pdf) |
| মুসলিম বিবাহ বিচ্ছেদ আইন, ১৯৩৯ | Dissolution of Muslim Marriages Act, 1939 | 1 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-12-11-14-10-25-186.-dissolution-muslim-marriage-act-1939.pdf) |
| গ্রাম আদালত আইন, ২০০৬ | Village Courts Act, 2006 | 1 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-22-13-46-39-222.-Vol-38,-Act-no-19-of-2006.pdf) |
| হস্তান্তরযোগ্য দলিল আইন, ১৮৮১ | Negotiable Instruments Act, 1881 | 1 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2023-12-03-11-45-40-54.-The-Negotiable-Instruments-Act,-1881.pdf) |
| ধূমপান ও তামাকজাত দ্রব্য ব্যবহার (নিয়ন্ত্রণ) আইন, ২০০৫ | Smoking and Tobacco Products Usage (Control) Act, 2005 | 1 | [2026 amendment](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/3/f6bd4f19-e1bf-4ad0-862e-45f8285c0d2e.pdf) |
| জুয়া প্রতিরোধ আইন, ২০২৬ | Gambling Prevention Act, 2026 | 1 | [Gazette](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/6/e0e46166-16a7-468b-bbf9-66d8139c85c6.pdf) |
| গুম প্রতিরোধ আইন, ২০২৬ | Enforced Disappearance Prevention Act, 2026 | 1 | [Gazette](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/8/959ed1a9-9cbd-47f2-991b-2938790257b5.pdf) |
| আইনশৃঙ্খলা বিঘ্নকারী অপরাধ (দ্রুত বিচার) আইন, ২০০২ | Law and Order Disrupting Crimes (Speedy Trial) Act, 2002 | 1 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-22-13-12-56-175.--Act-No-11-of-2002.pdf) |
| বাংলাদেশের সংবিধান | Constitution of Bangladesh | 1 | [Official text (2024 archive)](https://web.archive.org/web/2024/http://bdlaws.minlaw.gov.bd/act-print-957.html) |
| আইনগত সহায়তা প্রদান আইন, ২০০০ | Legal Aid Services Act, 2000 | 1 | [2026 amendment](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-legislativediv/2026/3/78f4e6ca-9f81-4c60-ad7a-7fa9b95b2f99.pdf) |
| পারিবারিক সহিংসতা (প্রতিরোধ ও সুরক্ষা) আইন, ২০১০ | Domestic Violence (Prevention and Protection) Act, 2010 | 1 | [Official PDF](http://old.bdlaws.minlaw.gov.bd/upload/bdcodeact/2024-01-29-11-38-59-297.-Law-No.58-of-2010.pdf) |

</details>

## Built with

[Next.js](https://nextjs.org/) 16, [React](https://react.dev/) 19, [TypeScript](https://www.typescriptlang.org/), [PostgreSQL](https://www.postgresql.org/) through [postgres](https://github.com/porsager/postgres), [NextAuth](https://next-auth.js.org/) for the reviewer sign-in, and the [Anek Bangla](https://fonts.google.com/specimen/Anek+Bangla) typeface.

## Who made it

Mahamudul Hasan Ratul: [portfolio](https://mahamudul-hasan-ratul.vercel.app), [GitHub](https://github.com/Artreeus), [LinkedIn](https://www.linkedin.com/in/artreeuss).

Found a mistake in a law or a section? [Open an issue](https://github.com/Artreeus/Ain_jani/issues), and please leave out real names and case details.
