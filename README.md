# Gloom Lore

PROJECT: IMMERSIVE HORROR STORY COMMUNITY PLATFORM

Build a production-quality, highly immersive horror storytelling website where people can:

1. Discover and read horror stories

2. Create accounts

3. Write and publish their own horror stories

4. Publish multi-chapter stories

5. Follow writers

6. Like/react to stories

7. Comment and discuss

8. Bookmark stories

9. Build personal reading lists

10. Receive notifications

11. Submit true paranormal experiences

12. Discover stories based on their interests

The platform should feel like a combination of:

Wattpad-style publishing

+

Reddit-style community

+

Netflix-style discovery

+

a premium cinematic horror magazine.

DO NOT make it look like a generic blog.

The website must feel immersive, mysterious, premium, cinematic and modern.

--------------------------------------------------

TECH STACK

--------------------------------------------------

Use:

Next.js 15+

TypeScript

Tailwind CSS

shadcn/ui

Supabase

Supabase Auth

PostgreSQL

Supabase Storage

Lucide React

Framer Motion

Use server components wherever appropriate.

Architecture should be production-ready and scalable.

--------------------------------------------------

DESIGN PHILOSOPHY

--------------------------------------------------

The experience should make users WANT to continue exploring.

Use ethical retention mechanisms:

• cliffhanger previews

• personalized recommendations

• continue reading

• related stories

• next chapter

• trending stories

• following feed

• bookmarks

• reading streaks

• notifications

• new chapters from followed writers

• curated collections

• atmospheric design

• excellent reading experience

Do NOT use manipulative dark patterns.

--------------------------------------------------

VISUAL IDENTITY

--------------------------------------------------

Create an extremely premium DARK horror aesthetic.

Do NOT create a cheesy Halloween website.

Avoid:

pumpkins

cartoon ghosts

excessive blood

cheap red gradients

horror clip-art

constant jump scares

Instead create sophisticated psychological horror.

COLOR PALETTE:

Background:

#080808

Secondary background:

#0D0D0F

Cards:

#121214

Elevated cards:

#171719

Primary text:

#F2EFE9

Secondary text:

#A5A1A0

Muted:

#696667

Accent:

#8E111B

Accent hover:

#B51624

Optional warm accent:

#C7A76A

Borders:

rgba(255,255,255,0.08)

Use red sparingly.

Red should indicate:

danger

important actions

live/trending elements

story highlights

--------------------------------------------------

TYPOGRAPHY

--------------------------------------------------

Use an editorial serif font for major headings.

Examples:

Cormorant Garamond

DM Serif Display

Playfair Display

Use a clean sans-serif for UI:

Inter

Manrope

Geist

Story reading typography should prioritize readability.

--------------------------------------------------

ATMOSPHERE

--------------------------------------------------

Use:

subtle film grain

soft vignette

fog textures

very subtle noise

cinematic photography

dark gradients

low-light imagery

soft shadows

glass effects where appropriate

slow ambient animations

Animations should feel unsettling but sophisticated.

Never make the interface difficult to use.

--------------------------------------------------

NAVBAR

--------------------------------------------------

Create a premium floating navbar.

LEFT:

Logo

CENTER:

Home

Discover

True Encounters

Series

Writers

Community

RIGHT:

Search icon

Notifications

Write

If logged out:

Sign In

Start Writing

If logged in:

Avatar

dropdown menu

Navbar should become slightly blurred/darker when scrolling.

--------------------------------------------------

HOMEPAGE HERO

--------------------------------------------------

Create a full-screen cinematic hero.

Use a dark atmospheric background image/video.

Example:

abandoned road at night

foggy forest

old Indian mansion

dim corridor

mysterious railway platform

Overlay with cinematic dark gradient.

Small badge:

STORIES FROM THE OTHER SIDE

Large heading:

Stories That

Follow You

After Dark.

Highlight:

After Dark.

in subtle dark red.

Description:

Read terrifying fiction, true encounters and forgotten legends — or share the story that still keeps you awake.

Primary CTA:

START READING →

Secondary CTA:

WRITE YOUR STORY

Below:

10K+ Stories

5K+ Writers

1M+ Reads

Only display real numbers once the platform actually has them.

--------------------------------------------------

TRENDING TONIGHT

--------------------------------------------------

Immediately after hero:

TRENDING TONIGHT

Subtitle:

Stories readers can't put down.

Create horizontal Netflix-style story cards.

Each card:

cinematic cover

category

title

author

rating

views

reading time

Example:

THE LAST TRAIN TO HOWRAH

True Encounter

12 min read

4.9 ★

Hover:

image zoom

dark gradient rises

story information appears

Read Now →

Allow horizontal drag/scroll.

--------------------------------------------------

CONTINUE READING

--------------------------------------------------

For logged-in users show:

CONTINUE WHERE YOU LEFT OFF

Card:

cover

story title

chapter

progress bar

Example:

The House Beyond the Banyan Tree

Chapter 7 of 12

████████░░ 68%

CONTINUE READING →

Persist reading progress.

--------------------------------------------------

CATEGORY EXPLORATION

--------------------------------------------------

Section:

ENTER THE DARK

Create visually rich category cards:

True Encounters

Paranormal

Indian Folklore

Haunted Places

Psychological Horror

Urban Legends

Village Horror

Hostel Stories

Train Stories

Short Horror

Supernatural

Mystery

Each category should have atmospheric artwork.

--------------------------------------------------

TRUE ENCOUNTERS

--------------------------------------------------

Create a special section:

THEY SWEAR IT REALLY HAPPENED.

True paranormal experiences submitted by readers.

Cards should include:

location

date

story

author or Anonymous

verified/unverified indicator

Example:

HOSTEL ROOM 217

Bhubaneswar, Odisha

"I stopped sleeping in that room after the third night."

READ EXPERIENCE →

--------------------------------------------------

INDIAN HORROR

--------------------------------------------------

Make Indian horror an important differentiator.

Section:

DARKNESS HAS MANY NAMES.

Collections:

Odisha Folklore

Bengal Ghost Stories

Rajasthan Legends

Himalayan Mysteries

Village Stories

Indian Urban Legends

Tantric Tales

Haunted India

Use respectful regional imagery.

--------------------------------------------------

STORY PAGE

--------------------------------------------------

This page is extremely important.

Create a distraction-free reading experience.

Top:

cover

title

author

follow button

metadata:

reading time

views

likes

comments

category

Example:

THE LAST TRAIN TO HOWRAH

by Arjun Sen

True Encounter • 12 min read

--------------------------------------------------

Story body should have:

maximum width: 700-760px

comfortable typography

font size:

18-21px

line-height:

1.8

Allow:

font size control

serif/sans-serif toggle

dark/sepia reading mode

fullscreen reading

--------------------------------------------------

READING PROGRESS

--------------------------------------------------

Add thin progress indicator at top.

Save progress automatically.

When reader returns:

Continue from Chapter 4?

[ Continue Reading ]

--------------------------------------------------

CHAPTER SYSTEM

--------------------------------------------------

Stories can contain chapters.

Bottom:

← Previous Chapter

Chapter 4 / 12

Next Chapter →

Make Next Chapter visually prominent.

--------------------------------------------------

CLIFFHANGER RECOMMENDATION

--------------------------------------------------

After story:

"If that disturbed you..."

Show:

3-5 related stories.

Use recommendation signals:

category

tags

reading history

liked stories

followed authors

--------------------------------------------------

REACTIONS

--------------------------------------------------

Instead of generic likes only, create horror-specific reactions:

😨 Terrifying

😱 Nightmare Fuel

🕯 Creepy

💀 Disturbing

❤️ Loved It

Store reaction counts.

--------------------------------------------------

COMMENTS

--------------------------------------------------

Create threaded comments.

Features:

reply

like

report

sort by top/new

author badge

Avoid overly bright UI.

--------------------------------------------------

AUTHOR PROFILE

--------------------------------------------------

Each writer gets a public profile.

Header:

avatar

username

bio

stats:

Followers

Total Reads

Stories

Likes

Buttons:

FOLLOW

Stories tab

Series tab

About tab

--------------------------------------------------

WRITE STORY

--------------------------------------------------

Create an excellent writing editor.

URL:

/write

Fields:

Story Title

Cover Image

Description

Category

Tags

Language

Story Type:

Fiction

True Experience

Location optional.

Content editor.

Support:

headings

bold

italic

quotes

scene divider

images

draft autosave

--------------------------------------------------

CHAPTER EDITOR

--------------------------------------------------

Allow:

Add Chapter

Chapter 1

Chapter 2

Chapter 3

Drag/reorder chapters.

Save Draft automatically.

--------------------------------------------------

PUBLISH FLOW

--------------------------------------------------

Writer clicks:

SUBMIT FOR REVIEW

Status becomes:

Draft

↓

Submitted

↓

Under Review

↓

Published

Admin can:

Approve

Reject

Request Changes

Trusted authors can later receive:

Verified Writer

--------------------------------------------------

SUBMIT TRUE EXPERIENCE

--------------------------------------------------

Create special form:

TELL US WHAT HAPPENED.

Subtitle:

Some stories aren't fiction.

Fields:

What happened?

Location

Approximate date

Category

Upload image optional

Allow:

Publish anonymously

Checkbox:

I confirm this is my personal account of the experience.

--------------------------------------------------

DISCOVER

--------------------------------------------------

Build advanced discovery page.

Filters:

Trending

Newest

Most Read

Highest Rated

Short Reads

Long Reads

True Stories

Categories

Language

Reading duration

--------------------------------------------------

SEARCH

--------------------------------------------------

Create instant search.

Search:

stories

authors

categories

tags

locations

Example:

Search "Bhubaneswar"

Results:

Haunted Hostel

Old Town Encounter

Khandagiri at Midnight

--------------------------------------------------

PERSONALIZED FEED

--------------------------------------------------

After onboarding ask:

WHAT SCARES YOU?

Select:

Ghosts

Psychological

Paranormal

Folklore

Haunted Places

True Encounters

Mystery

Urban Legends

Use selections to personalize homepage recommendations.

--------------------------------------------------

FOLLOW SYSTEM

--------------------------------------------------

Users can follow writers.

Feed:

FROM WRITERS YOU FOLLOW

When writer publishes:

notification.

--------------------------------------------------

NOTIFICATIONS

--------------------------------------------------

Examples:

Arjun published Chapter 8.

Someone replied to your comment.

Your story reached 1,000 reads.

Your story has been approved.

--------------------------------------------------

BOOKMARKS

--------------------------------------------------

Users can:

Save Story

Create Reading Lists.

Example:

Read Tonight

Indian Horror

Best Paranormal

Finish Later

--------------------------------------------------

READING HISTORY

--------------------------------------------------

Profile:

Reading History

Recently Viewed

Continue Reading

--------------------------------------------------

DAILY DISCOVERY

--------------------------------------------------

Create:

TONIGHT'S STORY

Every day feature one exceptional story.

Large cinematic card.

--------------------------------------------------

WRITER LEADERBOARD

--------------------------------------------------

Section:

VOICES FROM THE DARK

Show:

Trending Writers

Most Read

Rising Writers

Do not over-gamify.

--------------------------------------------------

STREAKS

--------------------------------------------------

Optional:

Night Reader 🔥

"You've read horror 4 nights in a row."

Keep this subtle.

Do not create compulsive or punitive mechanics.

--------------------------------------------------

SUBSCRIPTION

--------------------------------------------------

Create optional future premium system.

FREE:

Read free stories

Publish stories

Comments

Bookmarks

PREMIUM:

Ad-free reading

exclusive stories

premium series

offline reading

custom reading themes

Do NOT implement payment unless requested.

Prepare architecture for future integration.

--------------------------------------------------

ADVERTISEMENT POSITIONS

--------------------------------------------------

Prepare non-intrusive ad placements.

Never interrupt paragraphs every few lines.

Possible placements:

between homepage sections

after story recommendations

sidebar desktop

between story cards

Never damage reading experience.

--------------------------------------------------

CREATOR MONETIZATION

--------------------------------------------------

Prepare future creator dashboard.

Stats:

Total Reads

Followers

Engagement

Top Stories

Estimated Earnings

Potential future model:

platform revenue

↓

creator pool

↓

writers paid based on qualified reads

Do not implement financial payouts yet.

--------------------------------------------------

ADMIN DASHBOARD

--------------------------------------------------

Create secure /admin.

Dashboard:

Users

Stories

Pending Reviews

Reports

Comments

Categories

Analytics

Moderation queue.

Admin can:

Approve Story

Reject Story

Request Changes

Suspend User

Remove Comment

Review Reports

Feature Story

--------------------------------------------------

REPORTING

--------------------------------------------------

Every story/comment should have:

Report

Reasons:

Spam

Plagiarism

Harassment

Graphic Content

Copyright

Misinformation

Other

--------------------------------------------------

SEO

--------------------------------------------------

Every story needs dynamic metadata.

Example:

/story/the-last-train-to-howrah

Generate:

title

description

OpenGraph image

canonical URL

structured data

Create sitemap.

Use server rendering where beneficial.

--------------------------------------------------

PERFORMANCE

--------------------------------------------------

Target Lighthouse:

Performance > 90

Accessibility > 95

SEO > 95

Use:

Next/Image

lazy loading

optimized fonts

dynamic imports

image compression

server components

Avoid huge animation libraries where unnecessary.

--------------------------------------------------

MOBILE

--------------------------------------------------

Mobile experience is critical.

Design mobile-first.

Bottom navigation:

Home

Discover

Write

Library

Profile

Make story reading exceptional on phones.

--------------------------------------------------

HOMEPAGE ORDER

--------------------------------------------------

Build homepage in this order:

Navbar

Cinematic Hero

Trending Tonight

Continue Reading

Enter The Dark — Categories

True Encounters

Editor's Picks

Indian Horror Collections

Popular Series

Voices From The Dark — Writers

Tonight's Story

Submit Your Story CTA

Newsletter

Footer

--------------------------------------------------

FOOTER

--------------------------------------------------

Logo

"Stories live longer in the dark."

Explore

Categories

True Encounters

Writers

Community

Write

Guidelines

About

Legal

Privacy

Terms

Copyright

Content Policy

Social media.

--------------------------------------------------

MICROINTERACTIONS

--------------------------------------------------

Use sophisticated interactions:

story image zoom

cursor-follow glow sparingly

text reveal

card lift

soft red glow

image parallax

smooth section reveals

bookmark animation

reaction animation

reading progress

Do NOT make every element animated.

Animation should support atmosphere.

--------------------------------------------------

DATABASE

--------------------------------------------------

Create proper relational schema for:

profiles

stories

chapters

categories

story_categories

tags

story_tags

comments

comment_likes

story_reactions

bookmarks

reading_lists

reading_list_items

follows

reading_progress

reading_history

notifications

reports

story_views

Include:

created_at

updated_at

where appropriate.

Use proper foreign keys and indexes.

--------------------------------------------------

SUPABASE SECURITY

--------------------------------------------------

Implement Row Level Security.

Users can:

edit their own profiles

edit their own drafts

manage their own bookmarks

manage their own comments

Users must NOT:

edit other users' stories

access admin data

modify another user's statistics

approve their own submissions

Admin operations must be protected server-side.

--------------------------------------------------

CONTENT MODERATION

--------------------------------------------------

Because this is a user-generated platform, build moderation into the architecture from day one.

Stories should support:

Draft

Pending

Approved

Rejected

Archived

Comments should support reporting.

Create community guidelines page.

--------------------------------------------------

EMPTY STATES

--------------------------------------------------

Every feature must have beautiful empty states.

Example:

Bookmarks:

"Nothing saved... yet."

"Some stories deserve to follow you home."

[ Discover Stories ]

--------------------------------------------------

404 PAGE

--------------------------------------------------

Create custom horror 404.

Text:

YOU SHOULDN'T BE HERE.

"The page you're looking for disappeared."

[ Return to Safety ]

Use subtle fog animation.

--------------------------------------------------

LOADING

--------------------------------------------------

Do NOT use generic spinner everywhere.

Create atmospheric skeleton loaders.

Story cards should use skeleton placeholders.

--------------------------------------------------

FINAL DESIGN REQUIREMENT

--------------------------------------------------

The finished website must NOT look like:

WordPress blog

generic SaaS dashboard

basic news website

Halloween template

It should feel like a premium digital storytelling universe.

Think:

cinematic

editorial

mysterious

immersive

community-driven

highly readable

premium

The user should naturally move:

Homepage

→ Story

→ Next Chapter

→ Related Story

→ Author

→ Follow

→ Bookmark

→ Return later

without feeling manipulated.

Build reusable components.

Use realistic placeholder horror content instead of lorem ipsum.

Make every screen fully responsive.

Start by creating:

1. Design system

2. Database architecture

3. Homepage

4. Story reading page

5. Discover page

6. Authentication

7. Writer dashboard

8. Story editor

9. User profiles

10. Admin moderation dashboard

Do not build everything inside one component.

Use clean production-quality project architecture.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/9796721e-1aa7-4ac9-bbe5-54e5b2beacd3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
