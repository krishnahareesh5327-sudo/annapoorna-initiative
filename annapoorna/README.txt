ANNAPOORNA INITIATIVE: SETUP

Run on your laptop: unzip the folder (Extract All), then double-click index.html.
Internet is required. Use Chrome or Edge.

A. Firebase (database and login)
config.js already holds your project keys. In console.firebase.google.com, open
project annapoorna-1034f and check:
1. Build > Authentication > Sign-in method: Email/Password is enabled.
2. Build > Firestore Database exists (Production mode).
3. Firestore > Rules: delete everything, paste firestore.rules, press Publish.

B. Vercel (website)
1. Create a GitHub repository and upload all these files (not the zip itself).
2. On vercel.com: Add New > Project > import the repository.
3. Framework preset: Other. Leave build settings empty. Press Deploy.

C. Test on three phones
Create one Donor, one Receiver and one Volunteer account (different Gmail addresses).
Allow location when asked.
