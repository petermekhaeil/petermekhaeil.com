---
title: From one assistant to many bots
pubDate: 2026-12-17
description: How I went from one assistant to a bot per job.
tags:
  - ai
---

In June I wrote about my personal assistant [Tatl](https://petermekhaeil.com/building-my-personal-ai-assistant/). It was built using open source tools running on my homelab and it read my emails, calendar, and pulled in my fitness training data.

Six months later, I am now running many Grok Bots.

The challenge with one assistant is it was one chat with one memory store. All messages were coming through one chat. So I was getting inbox notifications mixed in with fitness training data. Now each bot has its own chat, so inbox stuff and training stuff never land in the same place.

I now have a bot per job, each with its own rules and memory:

![One assistant, then a team](/images/uploads/peter-bots-transparent.png)

Each bot has its own computer in the cloud, with a browser and a shell. That was the eye-opener for me, and it's why I've moved a lot of my coding to cloud agents too.

Grok Bot has its own secure vault. So I can store credentials securely for sites that Grok Bot needs to access. An example is my Shopping bot can log into its browser to do my shopping.

Grok Bot wakes up on events, it's always on. An example is my Claims bot that retrieves receipts from my email, submits them in my insurer's portal, then keeps checking the claim status and follows up when something's missing.

If you already track your workouts, training is a good way to break into this. My training bot pulls a few sources into one place. It reads my Garmin watch, my Strava activities, my Oura data, and my training plan from TrueCoach and Coached through APIs. Every day it checks what I did against the plan and sends me a check-in.

![Training sources feeding one bot](/images/uploads/peter-training-row.png)

![What my daily check-in looks like.](/images/uploads/training-daily-shareable.png)

Building your own personal assistant teaches you what's under the hood: a loop around a model, tools, a vault and memory. Grok Bot takes it one step further by packaging all of this in its own computer in the cloud.

If you've built your own assistant like I did, you already know the pieces. Try moving one job into Grok Bot. Pick the one you check the most, like your morning brief, or a training check-in if you track your workouts. To get started with creating your first bot, use [Dr Eggbot v2](https://x.ai/bot/marketplace/bots/dr-eggbot-v2) and tell it what you want the bot to do. It will create it for you.
