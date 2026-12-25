# Annapoorna Initiative

**Share food. Serve people.**

We've all seen it. A function ends and there's still plenty of good food left, while a few streets away someone is going to sleep hungry. Usually nobody wants to waste it. They just don't know whom to call, or how to get it there in time.

Annapoorna Initiative is our attempt to fix that with a simple web app.

## How it works

Say you have extra food. You log in as a donor, enter what it is, how many people it can feed, where to pick it up and how long it'll stay good. You also share your location.

For the first 4 minutes, receivers such as trusts, old age homes and holy places can claim as much as they need. Whatever is left then opens up to volunteers, who can collect it and deliver it.

At pickup, the donor shares a 4-digit OTP, so the food goes to the person who actually claimed it. And if food is past its safe time or has spoiled, we don't serve it. It gets marked for biogas instead.

## What you can do

**If you're donating:** post food, see who's coming for it, and send it to volunteers early if you don't want to wait.

**If you're receiving:** find food within 25 km, claim the number of meals you need and get directions.

**If you're volunteering:** pick up what's left, deliver it and keep track of how many people you've served.

## What we used

- Plain HTML, CSS and JavaScript, with nothing to build or install
- Firebase for login and the database
- OpenStreetMap for maps and Google Maps for directions

## Running it yourself

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. Turn on Email/Password under Authentication.
3. Create a Firestore database in production mode.
4. Copy everything from `firestore.rules` into the Rules tab and publish it.
5. Add your Firebase settings to `config.js`.

Now open `index.html` in Chrome or Edge. You'll need an internet connection.

To put it online, import this repository into [Vercel](https://vercel.com), pick **Other** as the preset and hit **Deploy**.

## Trying it out

Make three accounts (donor, receiver and volunteer) with different Gmail addresses, on separate phones or browsers. Post some food, claim part of it, and confirm the pickup with the OTP. Wait 4 minutes, then collect the rest as the volunteer.

## What it can't do yet

This is still a prototype, so a few things are missing:

- Location sharing and alerts stop when you close the page.
- We don't verify phone numbers, identities or food quality.
- Biogas is only marked in the app. We haven't connected with any plant.

## What's next

We'd like to verify phone numbers and trusts, add proper push notifications, and work with biogas and bioethanol plants so the money earned can support our volunteers.
