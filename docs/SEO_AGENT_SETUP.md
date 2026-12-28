# Weekly SEO agent: setup guide

How to switch on the weekly SEO agent for www.pikorua.in. Every **Thursday at about 06:10 IST** it reads Google Search Console and Google Analytics, compares our pages with the ones ranking above them, makes up to five improvements and checks them. A second, independent Claude then checks every line against the live listings. What it approves goes live by itself; anything it doubts stays open as a pull request (PR) for a person.

**Starting.** Two starters work without any of our computers: GitHub's own timer (many start times, because it can be hours late) and a Claude cloud task on Thursday and Friday, which pushes an empty commit that `seo-agent-start.yml` turns into a start. A developer's Mac is an extra backup, and so is the server if part 7 is ever done. Only the first start after Thursday 06:00 IST does the week's work.

**Messages.** GitHub emails the person named under `NOTIFY` in `seo-agent.yml` how every run ended: **LIVE**, **WAITING** (a person must decide), **NO CHANGE**, **UNDONE**, **URGENT** or **FAILED**. It is a comment on the pull request, or an issue when there is none. No message by Thursday noon means that nothing started: see part 6.

**To stop automatic publishing** and review every week by hand: open https://github.com/pikoruarealty/pikoruawebsite/settings/variables/actions, click **New repository variable**, name it `SEO_AUTO_PUBLISH`, value `off`. Delete it to switch publishing on again.

The agent's rules are in [SEO_AGENT.md](SEO_AGENT.md), the reviewer's in [SEO_REVIEW.md](SEO_REVIEW.md), and its history is in [seo-log.md](seo-log.md).

This repository is public. Paste keys only into GitHub's secret form or your own Terminal. Never into chat, email, an issue or a file here.

## Who does what

| Part | Who | Needed for |
| --- | --- | --- |
| 1. GitHub setting | Repository owner | Opening PRs |
| 2. Claude token | Holder of the Claude subscription | Running the agent |
| 3. Google Cloud: two APIs | Owner of the Google Cloud project | Enquiry data |
| 4. Google Analytics | Analytics administrator | Enquiry data |
| 5. GitHub secrets | Anyone who can push to the repository | Everything |
| 6. First runs | SEO developer | |

The agent works without parts 3 and 4, but it cannot see enquiries.

---

## Part 1. GitHub repository owner

The workflow asks for its own permissions, so the general setting can stay on "Read". Only one box is needed.

1. Open https://github.com/pikoruarealty/pikoruawebsite/settings/actions
2. Under **Actions permissions**, check that Actions are allowed. Change nothing if the site already deploys from GitHub.
3. Scroll down to **Workflow permissions**.
4. Tick **Allow GitHub Actions to create and approve pull requests**.
5. Click **Save** in that section.

Without it the agent still pushes its branch, and the run shows a link for opening the PR by hand.

---

## Part 2. Claude token

Make a new token for this repository. Do not reuse another project's.

1. Open **Terminal** on the Mac.
2. If `claude` works there, paste `claude setup-token` and press Enter. If it says "permission denied" or "command not found", paste this line instead, which uses the copy inside VS Code:

   ```bash
   "$(ls -d ~/.vscode/extensions/anthropic.claude-code-*/resources/native-binary/claude | sort -V | tail -1)" setup-token
   ```

3. The browser opens. Sign in to the Claude account that should pay for the runs.
4. Click **Authorize**.
5. Return to Terminal. A long token starting with `sk-ant-oat` is shown.
6. Select the whole token, even if it covers two lines, and copy it.
7. Save it in GitHub as `CLAUDE_CODE_OAUTH_TOKEN` (part 5).
8. Close the Terminal window.

Each run counts against that subscription's limits. When the token expires, make a new one the same way.

---

## Part 3. Google Cloud: turn on two APIs

The agent uses the existing robot login (service account) named `gsc-reader`. Do not create a new one: Google has been refusing new robots in Search Console and Analytics.

1. Sign in with the Google account that owns the `pikorua-seo` project.
2. Open https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com?project=pikorua-seo
3. Click **Enable**.
4. Open https://console.cloud.google.com/apis/library/analyticsadmin.googleapis.com?project=pikorua-seo
5. Click **Enable**.

---

## Part 4. Google Analytics

Open https://analytics.google.com and choose the www.pikorua.in property.

### 4a. Copy the property ID

1. Click **Admin** (gear, bottom left).
2. Click **Property details**.
3. Copy the **Property ID** at the top right. It is digits only, not the code starting with `G-`.
4. Save it in GitHub as `GA4_PROPERTY_ID` (part 5).

### 4b. Give the robot read access

1. On the Mac with the key file, paste this in Terminal. It copies the robot's email, which is not a secret:

   ```bash
   plutil -extract client_email raw ~/.config/pikorua/gsc-key.json | pbcopy
   ```

2. In **Admin**, click **Property access management**.
3. Click the blue **+**, then **Add users**.
4. Paste the email.
5. Untick **Notify new users by email**.
6. Tick **Viewer**.
7. Click **Add**.

**If Google says the email does not match a Google Account**, add it through Google's own API page instead. This is a workaround reported by other users, not an official fix:

1. Open https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1alpha/properties.accessBindings/create
2. In the **Try this method** panel, set **parent** to `properties/` followed by the property ID.
3. In **Request body**, paste this with the robot's email in place of `ROBOT_EMAIL`:

   ```json
   { "user": "ROBOT_EMAIL", "roles": ["predefinedRoles/viewer"] }
   ```

4. Click **Execute**.
5. Sign in with an account that is an Analytics administrator and allow access.
6. A green **200** means it worked.

### 4c. Mark enquiries as a key event

1. In **Admin**, click **Events** (under "Data display").
2. Find `generate_lead`.
3. Click the star beside it.

It counts from that day on. If the event is not listed, no enquiry has been recorded recently; look again after the next one.

### 4d. Record which form each enquiry came from

1. In **Admin**, click **Custom definitions** (under "Data display").
2. Click **Create custom dimension**.
3. In **Dimension name**, type `Lead source`.
4. Leave **Scope** on **Event**.
5. In **Event parameter**, type `lead_source`.
6. Click **Save**.

Data appears after 24 to 48 hours.

### 4e. Stop page views being counted twice

The site already counts each page a visitor moves to, and Google counts it again.

1. In **Admin**, click **Data streams**.
2. Click the website stream.
3. Under **Enhanced measurement**, click the gear.
4. Under **Page views**, click **Show advanced settings**.
5. Untick **Page changes based on browser history events**.
6. Click **Save**.

Leave Enhanced measurement itself switched on. Page views will drop from that day because the extra ones are gone.

---

## Part 5. GitHub secrets

**From Terminal** (works for anyone who can push, signed in with `gh auth login`). Nothing secret is shown on screen:

1. Copy the Claude token from part 2, then paste this line and press Enter:

   ```bash
   pbpaste | tr -d ' \n\r' | gh secret set CLAUDE_CODE_OAUTH_TOKEN -R pikoruarealty/pikoruawebsite
   ```

2. Paste these lines one at a time. In the last one, replace `123456789` with the property ID from part 4a:

   ```bash
   gh secret set GOOGLE_SA_KEY -R pikoruarealty/pikoruawebsite < ~/.config/pikorua/gsc-key.json
   gh secret set GSC_SITE_URL -R pikoruarealty/pikoruawebsite --body "sc-domain:pikorua.in"
   gh secret set GA4_PROPERTY_ID -R pikoruarealty/pikoruawebsite --body "123456789"
   ```

3. Clear the clipboard: `pbcopy < /dev/null`

**Or in the browser** (repository owner only): open https://github.com/pikoruarealty/pikoruawebsite/settings/secrets/actions

For each row:

1. Click **New repository secret**.
2. Type the name exactly.
3. Paste the value.
4. Click **Add secret**.

| Name | Value |
| --- | --- |
| `CLAUDE_CODE_OAUTH_TOKEN` | The token from part 2 |
| `GOOGLE_SA_KEY` | The whole key file. Copy it without showing it: `pbcopy < ~/.config/pikorua/gsc-key.json` |
| `GSC_SITE_URL` | `sc-domain:pikorua.in` |
| `GA4_PROPERTY_ID` | The digits from part 4a |

After pasting the key, clear the clipboard: `pbcopy < /dev/null`.

GitHub never shows a secret again. To change one, click its pencil. Leave the existing secrets for the website's deployment as they are.

---

## Part 6. First runs

The workflow appears in GitHub only after its own PR is merged into `main`.

1. Open https://github.com/pikoruarealty/pikoruawebsite/actions
2. In the left list, click **SEO agent (weekly)**.
3. Click **Run workflow**.
4. Tick **Only test the data collection**.
5. Click the green **Run workflow** button.
6. GitHub emails you **TEST** when it passed. To see the details, open the run, then **Measure and improve**, then the step **Pull Search Console, index status and GA4 data**. Each source should say "received". A "skipped" note names what is missing.
7. Repeat steps 2 to 5 without the tick for a full run. It opens a PR if it finds something worth changing.

If a run fails:

| Message | Meaning |
| --- | --- |
| Claude rejected the request | The token is wrong or expired (part 2), or the plan's limit is used up |
| refused to open the pull request | The box in part 1 is not ticked |
| private-numbers FAIL or seo-guard FAIL | The agent broke a rule, and nothing was proposed. Run it again |

---

## Part 7. Start it from the server (optional)

Not needed while the cloud task works.

1. Sign in to GitHub as the repository owner and open https://github.com/settings/personal-access-tokens/new
2. **Token name**: `Weekly SEO agent`. **Expiration**: one year. Put the date in the calendar.
3. **Repository access**: **Only select repositories**, then `pikoruawebsite`.
4. **Permissions**: add **Actions** and set it to **Read and write**. Nothing else.
5. Click **Generate token** and copy it.
6. On the server run `sudo /opt/pikorua-website/deploy/start-seo-agent.sh --install`, paste the key and press Enter. It should say **GOOD**.

The log is `/var/log/pikorua-seo-agent.log`. A new key replaces the old one with the same command; `--uninstall` removes it.

---

## Reviewing a held PR

The section **Independent review** at the end of the PR says what the person must decide.


1. Read **Summary**, **What to check** and **Risks**.
2. Confirm every new fact, price or percentage. **Please check these by eye** lists them.
3. Check that nothing shows real traffic or enquiry figures.
4. Pass **Needs from the team** on to the right people.
5. Copy the Google Business Profile post into the profile by hand.
6. Merge only when satisfied. Avoid business hours, and Monday, Wednesday and Friday around 09:30 IST, when the blog runs.

The full check, build and crawl run inside the agent's own run. The usual CI/CD check does not start for PRs opened by a workflow. To make it run, close the PR and reopen it.

To undo a merged change, open the merged PR and click **Revert**, then merge the new PR.

## Running it on a Mac

| Command | What it does |
| --- | --- |
| `npm run seo:report` | Pulls fresh data and opens a private report with real figures. Never upload it |
| `npm run seo:data` | Only pulls the data, into a folder Git ignores |
| `npm run seo:pages` | Compares rivals and measures phone speed (speed needs Google Chrome) |
| `npm run seo:verify` | Runs every check, build and crawl in a temporary copy |

To include enquiries, save the Analytics property ID in `~/.config/pikorua/ga4-property-id`.

To pause the agent, open **Actions**, **SEO agent (weekly)**, the **⋯** menu, then **Disable workflow**.

## Bing and Copilot

After each deploy, `seo-indexnow.yml` tells Bing which pages changed that day. It needs no setup.
