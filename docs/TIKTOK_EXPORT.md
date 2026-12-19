# TikTok's data export

Researched in December 2026. **No real export was available during development.** The layouts below come from the
sources at the end and are tested with synthetic files in the same format. Check a real export before release.

## The file

Requested in the app under Profile → ☰ → Settings and privacy → Account → Download your data. It's usually ready in a few minutes,
though TikTok says it can take a few days. It stays available for up to 4 days, and may lack the last 24 to 48 hours. It is a ZIP in one of two formats:

- **JSON**: one file, `user_data_tiktok.json` (older exports: `user_data.json`).
- **TXT**: a folder of files such as `Your Activity/Watch History.txt`, with `Label: value` lines. File names and labels are
  translated into the app's language. Only English ones are supported, and others get a message that suggests JSON.

| Data | Current JSON path | Older JSON path | Fields |
|---|---|---|---|
| Watch history | `Your Activity` › `Watch History` › `VideoList` | `Activity` › `Video Browsing History` › `VideoList` | `Date`, `Link`, in some exports a title and caption |
| Likes | `Likes and Favorites` › `Like List` › `ItemFavoriteList` | `Activity` › … | `date`, `link` (lower case) |
| Favorite videos | `Likes and Favorites` › `Favorite Videos` › `FavoriteVideoList` | `Activity` › … | `Date`, `Link` |
| Searches | `Your Activity` › `Searches` › `SearchList` | `Activity` › `Search History` › … | `Date`, `SearchTerm` |
| Shares | `Your Activity` › `Share History` › `ShareHistoryList` | `Activity` › … | `Date`, `SharedContent`, `Link`, `Method` |
| Comments | `Comment` › `Comments` › `CommentsList` | `Comment` › `CommentsList` | `date`, `comment` |
| Following, followers | `Profile And Settings` › `Following` / `Follower` | `Activity` › `Following List` / `Follower List` | `Date`, `UserName` |
| LIVEs watched | `TikTok Live` › `Watch Live History` › `WatchLiveMap` | same | a map of `WatchTime`, `Link` |

The parser finds sections by name at any depth, ignoring case, spaces and spelling ("favourite"), so another move does not
break it. An empty list is often written as `null`.

**Dates** look like `2026-03-01 21:04:09`. JSON names no time zone. The TXT export writes the same values with "UTC", so dates
without a zone are read as UTC and then shown in the viewer's zone, including daylight saving.

## What can be calculated

| Statistic | Basis |
|---|---|
| Videos watched, by month, weekday, hour and day; streaks; busiest day | Exact counts |
| Searches, likes, favorites, comments, shares, follows | Exact counts |
| Rewatches | Exact, by video ID. Repeats within two minutes count once |
| Likes per video | Exact, only over the days both lists cover |
| Watch time, sittings | **Estimated** from the time between videos. Gaps over 5 minutes end a sitting |
| Scroll distance | **Estimated** at 14 cm per video |
| Age of a video when watched | **Derived** from the video ID, whose top 32 bits hold its creation time. TikTok doesn't document this |
| Top creators | Only if links contain `/@name/` or there is an author field. Usual links (`tiktokv.com/share/video/…`) don't |
| Topics | Only from hashtags in captions, if the export has them |

## What can't

- **Real watch time.** No documented field holds it. Some exports have an undocumented `timepertiktok` value of unknown meaning,
  which is ignored.
- **Creators and topics for a usual export.** Looking videos up online would reveal what someone watched, so the app doesn't.
- **Anything outside the covered dates.** Sources disagree on how far watch history goes back, so the app shows the dates it found and
  never treats the rest as zero.
- **Unfollows, removed likes, lost followers.** Lists only hold what still exists.

## Never read

Direct messages, AI chats, login history and IP addresses, device and ad IDs, email, phone, birth date, location, ads data, shop
orders, purchases, wallet, autofill, block list. Links to your own posts are signed download URLs, so they are dropped.

## Sources

- [TikTok: Requesting your data](https://support.tiktok.com/en/account-and-privacy/personalized-ads-and-data/requesting-your-data)
- [TikTok for Developers: data types](https://developers.tiktok.com/doc/data-portability-data-types)
- [RLEAPP](https://github.com/abrignoni/RLEAPP), a forensic tool that reads both JSON layouts
- [playbackstats](https://github.com/ronething/playbackstats) and [ttwrapped](https://github.com/EKO-GITHUB/ttwrapped), for the 2026 layout, the TXT format and time zones

These were read to learn the format. No code was copied.
