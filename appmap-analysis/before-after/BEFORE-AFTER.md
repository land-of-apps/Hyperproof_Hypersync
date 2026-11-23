# Before and after each fix, as AppMap recorded it

For every fix shown in the video: the recorded behavior before it (the finding), the code change, and the
recorded behavior after it, on the `appmap-fix` branch. The `.html` versions are the same
diagrams as standalone pages. Recordings are in `../evidence/` (before) and `../fix-evidence/` (after).

## 1. One user, listed many times

**Before the fix:** One user, listed many times

![Before the fix: One user, listed many times](1-repeat-cursor-before.png)

**The fix:** Stop the sync on a repeated cursor

![The fix: Stop the sync on a repeated cursor](1-repeat-cursor-fix.png)

**After the fix:** The sync stops

![After the fix: The sync stops](1-repeat-cursor-after.png)

## 2. The same name, twenty-five times

**Before the fix:** The same name, twenty-five times

![Before the fix: The same name, twenty-five times](2-user-picker-before.png)

**The fix:** Stop on a repeated cursor or page

![The fix: Stop on a repeated cursor or page](2-user-picker-fix.png)

**After the fix:** The picker lists Ada once

![After the fix: The picker lists Ada once](2-user-picker-after.png)

## 3. A next-page link can take the vendor's token elsewhere

**Before the fix:** A next-page link can take the vendor's token elsewhere

![Before the fix: A next-page link can take the vendor's token elsewhere](3-token-host-before.png)

**The fix:** Follow next-page links on the vendor's host only

![The fix: Follow next-page links on the vendor's host only](3-token-host-fix.png)

**After the fix:** The token stays with the vendor

![After the fix: The token stays with the vendor](3-token-host-after.png)
