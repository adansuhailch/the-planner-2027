# Plan B: Android app with reminders (postponed)

Saved on 2026-12-29. Start when the college PC with Android Studio is available.

**Goal:** reliable daily reminders without a backend, about 5 a day, with custom playful messages.

**Approach:** wrap the existing web app with Capacitor and use `@capacitor/local-notifications`. The web version stays as it is.

**Before starting**

- The owner approves adding Capacitor to the stack.
- Note the phone's Android version.
- Check that the college PC allows installing Android Studio and has enough free space.
- Download a backup: the Android app starts with empty data.

**To design:** reminder times and messages, cancelling reminders for finished goals, exact-alarm permission, battery-saving delays, and how app updates are delivered.
