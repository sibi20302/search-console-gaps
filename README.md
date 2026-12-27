# Search Console Gaps

Find long searches that Google shows your site for, but people rarely click.

Long searches read like questions to an AI assistant. If your page ranks for one and nobody clicks, it may not be answering the question clearly.

## Use it

1. Download this repo and open `index.html`. There is nothing to install.
2. Click **Try a sample**, or follow the steps on the page to export your own data from Google Search Console.

Your file is read in your browser and never uploaded.

## What it tells you

| Next step | Meaning |
|---|---|
| Add a direct answer | Average position is 10 or better, but few people click |
| Ranks too low | Average position is worse than 10, so few clicks are normal. Work on ranking first |
| Check ranking | The export has no position |

By default it keeps searches of 8 or more words, with at least 50 impressions and a CTR of 2% or less. You can change all three.

## Limits

- Search Console exports stop at 1,000 rows and leave out rare searches for privacy.
- The queries export does not say which page ranked.
- Position is an average, so treat the next step as a hint.
- A low CTR can also mean that Google answered the question on the results page.

## Tests

`node --test test.mjs`

Built with help from Claude.
