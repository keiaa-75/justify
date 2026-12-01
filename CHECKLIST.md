# Behavior checklist

This describes how the app behaves before the rework. It was written from the source code, so run it once now and correct anything that doesn't match.

Test on a wide screen and on a phone-sized screen (720px wide or less).

## Sign-in

- [ ] Visiting the app while signed out opens `#/login` inside the existing document; the browser does not navigate to a separate login page.
- [ ] The login route fills the viewport, hides the regular app shell, and presents the prompt directly on the page without a card.
- [ ] The Justify mark above the heading uses `assets/favicon-white.svg`.
- [ ] The Google button shows a black, monochrome G brandmark and dark text normally; on hover, both the G and button text turn white, with no background shape behind the G.
- [ ] The account restriction and first-time sign-in explanation sit as small microcopy at the bottom of the login page.
- [ ] A verified `@cvsu.edu.ph` Google account signs in and opens Home.
- [ ] Other accounts are rejected with an error message.
- [ ] Closing the Google popup shows a message and re-enables the button.
- [ ] Visiting `#/login` while signed in redirects to the pending destination or Home.
- [ ] A shared episode link opened while signed out opens that episode after sign-in.
- [ ] An expired session preserves the protected route the user was trying to access.
- [ ] Explicit logout clears any pending destination; the next successful sign-in always opens Home.
- [ ] Firebase auth state populates the shared store's `user` and `authStatus` values.
- [ ] If sign-in can't be confirmed within 10 seconds, the page shows a reload message.

## Profile menu

- [ ] The avatar shows the Google photo, or an initial if there is none.
- [ ] The menu shows the name, email and **Log out**.
- [ ] Clicking outside or pressing `Esc` closes it. Phones also have a close button.
- [ ] **Log out** returns to `#/login` without a document reload.
- [ ] After logging in again, the app opens Home and the logout control is enabled for the new session.

## Home

- [ ] Ten episode cards (including the outro) and 14 member cards appear.
- [ ] Carousels scroll. With a mouse, arrows appear only where there is more to see.
- [ ] Selecting an episode card opens that episode.
- [ ] Selecting a member card opens the episode assigned to that member.
- [ ] The home button and logo reset the search and return Home without stopping audio.

## Search

- [ ] The placeholder text types itself until the field is focused.
- [ ] Episodes filter by title or episode label (such as "Episode 3").
- [ ] Members filter by name or role.
- [ ] A message appears when a section has no results.
- [ ] The clear button and both **Show all** buttons reset the results.
- [ ] Typing while an episode is open returns to the results.

## Episode page

- [ ] The video starts, and the title, label and abstract match the episode. If the browser blocks autoplay, pressing play starts it.
- [ ] Featured members appear. The outro has no such section.
- [ ] **Next episodes** lists the other nine, starting after the current one.
- [ ] The address ends in `#/episode/epN`.
- [ ] The browser's back button and `Esc` close the page. Phones also have a back arrow.
- [ ] Audio continues after the page is closed.
- [ ] Reopening the current episode doesn't restart it.
- [ ] A shared episode link opens that episode, and back returns Home.

## Player

- [ ] Pressing play with nothing loaded opens Episode 1.
- [ ] Play and pause match the video's state.
- [ ] The title, cover, time and progress bar update. The bar can't be used to seek.
- [ ] On wide screens, previous and next change episodes and wrap around at both ends.
- [ ] A finished episode moves to the next one. The last one stops.
- [ ] **Open Player** is disabled until an episode is loaded.
- [ ] **Open Player** and the now-playing area reopen the episode page.

## Library and sharing

- [ ] The heart saves and removes an episode, with a short message.
- [ ] Saved episodes appear in the library and open when selected.
- [ ] The share button copies the episode link on `localhost`.

## Phone layout

- [ ] The tabs switch between Home, Search and Your Library.
- [ ] The Search tab shows and focuses the search field.
- [ ] An empty library shows a hint.
- [ ] The mini player appears once an episode is loaded and hides on the episode page.
- [ ] The mini player has a heart and play button, without previous and next.

## Quiz

- [ ] **Take Quiz** opens the quiz. Leaving Home stops the podcast.
- [ ] The timer is always on at 20 seconds per question; shuffle is off by default and can be changed before starting.
- [ ] There are 10 questions, each with a 20-second countdown.
- [ ] In the last 6 seconds the timer flashes and ticks.
- [ ] A correct answer gives 100 points, plus 5 per second remaining.
- [ ] The **Next** button stays visible and clickable after an answer or timeout.
- [ ] Correct answers play a sound and show confetti.
- [ ] Wrong answers and timeouts reveal the correct answer and an explanation.
- [ ] The results show the score, points and top 10 leaderboard, with your row highlighted if listed.
- [ ] Only your first submitted score is saved.
- [ ] The quiz cannot be exited before completion; **Back to Justify** is available on the results screen.

## Known issues

These exist before the rework. Don't count them as new bugs.

- Question 5 lists "Retributive Justice" twice.
- **Create playlist**, the **+** button and the language button do nothing.
- Saved episodes disappear after a reload.
- Sharing fails when the app is opened through a local IP address.
- The runtime label on the episode page is always hidden.

## Planned changes

These behaviors change on purpose during the rework:

- Opening the quiz will pause the podcast and keep the app open.
- Search and Your Library will have their own routes on phones.
- Page addresses use hash routes such as `#/episode/ep3`.
- Login is a public full-page SPA route at `#/login`; the remaining application routes are protected.
