# Change log

## 20.19.0 &mdash; 2026-12-31

The amber row under the score now says how big the cut is next to what was planned. Words only: no score and no line of the bar changes.

- **One planned amount:** &ldquo;last only if you cut back to about $6,730 a month, 15% less than planned, typically for most of retirement.&rdquo;
- **Spending that drops later:** &ldquo;last only if you spend about 20% less than planned, a cut of around $1,740 a month, typically for most of retirement.&rdquo; It gave only the dollars, with nothing to compare them with. The share comes first there because each year&rsquo;s cut is measured against that year&rsquo;s own planned amount.

**Known limits:** when spending drops later, the dollars are a typical cut across two planned amounts, so they can be several points away from the percentage of either one.

## 20.18.0 &mdash; 2026-12-31

The score on Results now shows what it is made of. No plan&rsquo;s score changes, and nothing new is asked.

- **&ldquo;Can you spend what you planned?&rdquo;** stands under the score as a bar of 100 lines, each 1% of the simulations, with the 90% goal marked across it. Green lines last on the spending in the plan. Amber lines last only because of automatic cuts. Red lines run out of money. Shorter lines had less to live on, so it can be read without the colors.
- **Each part in words and dollars:** &ldquo;72% would last on the everyday spending you planned, $7,920 a month, without automatic cuts. 19% last only if you cut back to about $6,730 a month, typically for most of retirement. 9% run out of money even so, typically around age 90.&rdquo; Green and amber add up to the score exactly.
- **Amber means the cuts made the difference,** not only that there were some. Every simulation is run with and without the cuts, on the same markets. How often cuts came stands under the parts: &ldquo;Nobody can tell ahead of time which ones need cuts, so spending was lowered in about 69% of the simulations.&rdquo;
- **The amount to cut back to** comes from the simulations that needed it. The sentence it replaces used every simulation that had a cut, which can be a smaller one.
- **A plan with automatic cuts off** has two parts, and they are ready with the score. With an amount to leave behind there is a part for money that lasts but leaves less, in thinner lines.
- **It replaces** the sentence about cuts and &ldquo;What if we don&rsquo;t cut back?&rdquo;, because it answers both. The way to what would help is still there, under the bar. If the bar can&rsquo;t be worked out, the sentence comes back.

**Under the hood:** `engine.js` and the scoring are unchanged. `MockEngine.outcomesAsync` counts the outcomes in the background (`ScorePool` kind `split`); `PlanChanges.bar` has the words.

**Known limits:** the height of a color is a typical figure for its group, not each line&rsquo;s own. The bar speaks of the two of you together; the second score keeps its own box and has no bar.

## 20.17.0 &mdash; 2026-12-30

A plan that is at 90% only because it cuts back now says so. No plan&rsquo;s main score changes. A plan that never cuts back sees what it saw before.

- **The headline** for such a plan is &ldquo;Your money lasts if you can live on less than you planned.&rdquo; It said &ldquo;even in rough markets&rdquo;. Beside the score, &ldquo;Depends on cutting back&rdquo; in amber stands where &ldquo;On Track&rdquo; stood. The opening screen and the end of &ldquo;Update my numbers&rdquo; say it too.
- **What it asks of you,** in one sentence from the plan&rsquo;s own simulations: &ldquo;In most simulations, everyday spending fell from $7,920 to about $6,420 a month, typically for most of retirement.&rdquo;
- **&ldquo;What if we don&rsquo;t cut back?&rdquo;** opens to the score without automatic cuts, and the way to what would help.
- **Until that is checked, or if it can&rsquo;t be,** the headline claims only the score, and nothing says On Track.
- **Try changes shows scores without automatic cuts for these plans,** and says so at the top. With the cuts counted, most changes read &ldquo;No change&rdquo;: spending $800 a month less took one couple from 99% to 99%. Without them it is 82% to 94%. After Keep, Results says what the change did to that score.
- **For one of you left alone,** the second score has the same word when it depends on cuts, with the score without them.
- **&ldquo;After bad years&rdquo; is now &ldquo;when savings are stretched&rdquo;.** Cuts come when a year&rsquo;s bills would take more than 6% of savings (the ceiling in your settings), and that can happen without one bad year.
- **&ldquo;Without cutting back&rdquo; is now &ldquo;without automatic cuts&rdquo;,** so it can&rsquo;t be misread beside a suggestion to spend less. &ldquo;Automatic adjustments&rdquo; are called automatic cuts too.

**Under the hood:** `engine.js` and the scoring are unchanged. `PlanChanges.leans`, `leansAlone`, `status`, `cutsLine` and `plain` read ScorePool.

**Known limits:** for a plan under 90%, the suggested changes and their scores still count the cuts, as in V20.16. The same is true on Results when only the one left alone is under 90%. The warning about Roth money is still worked out at the amount with cuts.

## 20.16.0 &mdash; 2026-12-30

Compass no longer suggests spending more, or stopping work sooner, on the strength of automatic spending cuts. No plan&rsquo;s score changes. A plan that never cuts back sees nothing new.

- **Room to spare is tested without cutting back,** for both of a couple. Before, the amount counted on the plan spending less in some years and didn&rsquo;t say so: one couple was told $2,500 a month more, and would have been at 53% without cutting back. Now they are told about $330.
- **A plan that needs cutting back to be at 90%** is told there is no room to spend more, because it already counts on cutting back. The sum left at the end isn&rsquo;t repeated there; it stands in the year-by-year part.
- **&ldquo;Could you stop sooner?&rdquo;** comes, for a plan that uses automatic cuts, only when the plan stays at 90% without them.
- **A plan under 90% is held to the same standard.** What spending alone would take is now the amount that gets there without automatic cuts: about $3,250 a month less for one couple, not $1,590. When the suggested changes reach 90% only by cutting back, Results says so under them, &ldquo;Without cutting back, this would be 57%,&rdquo; in the place of the note on why the gains don&rsquo;t add up.
- **Safe to spend,** in your plan at a glance, leads with the amount that holds without automatic cuts. The higher one stands beside it, with its reason.
- **Try changes** says what a score of 90% or more would be without cutting back, when it would be under 90%: &ldquo;Without cutting back, this would be 53%.&rdquo; Keep waits for that answer. If it can&rsquo;t be worked out, the page says so and Keep can be used. The changes in the list that ask for more, like spending more or stopping sooner, say it before they&rsquo;re tapped. A plan that needs cutting back is offered changes that help it instead of ones that ask for more.
- **Spending under $1,200 a year:** the room for a couple is now tried on the one left alone too, with or without cuts.
- **A warning about Roth money** called the amount with cuts the recommended budget. It doesn&rsquo;t any more.

**Under the hood:** `engine.js` and the scoring are unchanged. The amount without cuts was already worked out; `PlanChanges.bare` and `holds` read it and ScorePool.

**Known limits:** for a plan under 90%, which changes are suggested and the score beside each still count cutting back. For a plan at 90% that needs cutting back, the list on Try changes often reads &ldquo;No change&rdquo;, because its scores count the cuts too; the line under a change says what it does without them. The warning about Roth money is still worked out at the amount with cuts. The headline and &ldquo;On Track&rdquo; don&rsquo;t say yet that a plan depends on cuts: that wording is the next release.

## 20.15.0 &mdash; 2026-12-28

A couple&rsquo;s second score, for one of you left alone, stands in one place instead of beside every change. No plan&rsquo;s score changes.

- **On Results the second score appears once,** in its box under the first score and its picture. The suggested changes give one number each, and so do the optional details further down.
- **On Try changes there is one score.** A line about the one left alone comes only when a change would hurt them, or when the two of you are at 90% and they aren&rsquo;t. It says who died and compares that person with their own score today, because &ldquo;you alone&rdquo; and &ldquo;your partner alone&rdquo; could switch from one row to the next.
- **Changes are ordered by the score for the two of you.** The lower of the two scores decided before. A change that would lower the second score isn&rsquo;t suggested on Results. It is still on Try changes, with the line that says so.
- **When the two of you are at 90% and the one left isn&rsquo;t,** the suggestions are about them, and say so. So does Try changes, for as long as that&rsquo;s so.
- **&ldquo;Could you stop sooner?&rdquo;** says so when it would take the one left under 90%.
- **&ldquo;All three together&rdquo; says why it is less than the three added up:** the changes overlap. It says it only when it&rsquo;s so.

**Known limits:** a change that helps only the one left alone reads &ldquo;No change&rdquo; on Try changes while the two of you are under 90%. A detail&rsquo;s own page still shows both scores, because an answer about a pension moves only the second.

## 20.14.0 &mdash; 2026-12-28

Results in the order people ask about it, and one place to try changes. The same two pages on a phone and a laptop. No plan&rsquo;s score changes and nothing new is asked.

- **Results answers one question at a time:** does your money last, for how long, and what gets you to 90%. It opens with a plain sentence, then the score beside what it counts, then one picture: how often your money lasts at each age, ending at the score, with the 90% goal drawn across it.
- **What gets you closer to 90%:** the three changes that help your plan most, each a different kind, and all three together, as bars against the same 90% line. A line says what spending alone would take. A very low score is told in ages instead, because a point or two there says little. A plan past 90% sees what room it has and whether you could stop work sooner.
- **Everything else is still there, closed until you want it:** year by year, a month of bills, what could lower your score, details you could add, what Compass filled in, your plan at a glance, what&rsquo;s behind the score. A phone now has the year-by-year charts and table, which were only on a laptop.
- **One place to try changes.** Your plan on one side, your plan with these changes on the other. Eleven changes, each with its new score before you tap it, then minus and plus for the amount, either side of what your plan has now. Hold a button down and it keeps going. Nothing goes into your plan until you tap Keep, and Undo takes it back. A phone could only take the suggested amounts before, and a laptop had sliders that worked another way.
- **On a laptop the two sit side by side** from 1000 pixels wide. Below that, and on a phone, they are two tabs.
- **Room to spend counts both of you.** For a couple past 90%, the amount you could add is one that keeps both scores at 90% or more. It was checked for the two of you together only.
- **With an amount to leave behind,** the sentences tell apart money that runs out and money that lasts but leaves less than you want.
- **Save on either page** keeps what you&rsquo;re trying in the file, and says so. A phone left it out.
- **Three tabs instead of four.** Charts is gone as a tab: its charts are in the year-by-year part of Results.

**Gone:** the picture of stocks and bonds over time, the four big figures that repeated the score, and the short list of what each word means, which is now behind the &ldquo;i&rdquo; beside the score.

**Under the hood:** `engine.js` is unchanged. `lasts` (real-engine.js) also carries the share by age for the picture, from the runs already made for the score. New: `plan-changes.js` (rules and words) and `results-page.jsx` (both pages). `phone-try.js`, `phone-try.jsx`, and the laptop&rsquo;s Try Changes and Charts screens are gone.

**Known limits:** the sample plan can be tried but not kept. The long view of My numbers still has its eight chapters. Compass doesn&rsquo;t keep earlier versions of a plan beyond the one Undo.

## 20.13.0 &mdash; 2026-12-28

The result in plain words, and help with the numbers people guessed at. No plan&rsquo;s score changes. One new box, and it is optional.

- **The score says what it is.** &ldquo;Your money lasted until you were 94 and your partner was 92 in 39% of the simulations&rdquo; stands right under it, with what On Track, Tight, Shaky and At Risk stand for. Scores are percentages everywhere, and &ldquo;futures&rdquo; are simulations.
- **What falling short looks like.** &ldquo;At 80, you still had enough money in 91% of the simulations. By 94, that&rsquo;s down to 39%. Running out means your savings are gone. Social Security keeps coming. At 81, it pays about 44% of your bills.&rdquo; Before, it said that expenses go unpaid, which people read as having nothing.
- **&ldquo;Monthly paycheck&rdquo; is now &ldquo;Monthly bills&rdquo;,** in today&rsquo;s dollars. The old figure was in the dollars of a year far off and read as money coming in.
- **All the suggestions together** have a score of their own on Results, on a phone too, for one person and for couples.
- **A total under spending:** &ldquo;$34,800 everyday + $13,800 rent = $48,600 a year, before health costs and tax.&rdquo;
- **Next waits** until pay, savings and Social Security are yours or you&rsquo;ve said our example is right. A plan that has been on Results once is never held.
- **&ldquo;What your employer adds&rdquo;** has a box of its own on the pay step. It was hidden in the optional details, and people counted it twice or not at all.
- **No statement at hand?** Under each Social Security box, a rough estimate from pay, and where to find the real figure. It goes in only if you ask, and Results says that it is an estimate until you type another.

**Under the hood:** `engine.js` is unchanged. `lasts` and `stillPaid` (real-engine.js) are read from the runs already made for the score.

**Known limits:** the entry help is on the short path only; the long view has the new Results words and nothing new to fill in. The estimate assumes work from 22 and pay that grew 2% a year faster than prices of wages, as Social Security&rsquo;s own Quick Calculator does; it was within 2% of that calculator on the plans compared.

## 20.12.0 &mdash; 2026-12-27

Suggested changes can be tried on a phone. No plan&rsquo;s score changes, nothing new is asked, and the laptop works as before, apart from one line of explanation (the last item).

- **Tap a suggestion on Results** and it opens on a page of its own: your saved plan on one side, the change on the other, with the score, or both scores for a couple. **Keep** puts it in the plan, **Undo** leaves the plan as it was. Before, the suggestions on a phone looked like buttons and did nothing.
- **One rule for the colors:** cream is the saved plan, dark is something being tried. While something is being tried, a dark line under the tabs says so on both pages, and Save and Load on Results give way to &ldquo;Your saved plan, without what you&rsquo;re trying&rdquo;.
- **More than one at a time.** The page has a switch for each suggestion, so one can be swapped for another. It says when a change helps one score and costs the other, when it would make your lowest score lower, and when a second change adds nothing on top of the first.
- **Looking away keeps it.** Going to My numbers or back to Results loses nothing. If you change the very number a suggestion starts from, that suggestion goes and Results says so. It is held in memory only, so closing the page drops it and leaves the plan as it was.
- **After Keep,** the note above the score says what it did, with its own Undo. If the same kind of change would still help, the list offers &ldquo;another 10%&rdquo; or &ldquo;2 more years&rdquo;.
- **An optional detail** goes straight into the plan, so opening one while something is being tried asks you to keep or undo that first, and opens it if you undo.
- **One person&rsquo;s suggestions** sit right under the score on a phone, where a couple&rsquo;s already were. They were at the foot of the page.
- **It is the same draft as Try Changes.** Turning a phone sideways can bring up the laptop layout: what you were trying is on Try Changes there, and the other way round.
- **&ldquo;And your partner at 54&rdquo;** on a phone now says that your partner has no pay, so their date just follows yours.
- **&ldquo;How fast prices rise&rdquo;** no longer says a higher number always makes the test harder. For a household living mostly on Social Security it can raise the first score, because the check rises with prices and health costs have a rate of their own. The list now says that beside the points when it happens. The math is unchanged and right: with both rates raised, the score falls.

**Under the hood:** `engine.js` is unchanged. Two new files, `phone-try.js` (rules and words) and `phone-try.jsx` (screens). If one is missing or an older neighbor is still held by the browser, the phone shows its suggestions as before.

**Known limits:** a phone can try only the suggested changes; moving a dial by any amount is still on a laptop. The sample plan&rsquo;s suggestions can&rsquo;t be tapped, because there is nothing of yours to keep. The score of what&rsquo;s being tried isn&rsquo;t shown on Results itself, only on its own page.

## 20.11.0 &mdash; 2026-12-27

Two changes to a couple&rsquo;s second score, the one for whoever would be left alone. No plan&rsquo;s first score changes. The second one changes only when someone answers the new question. A page for one person, and for a couple with no pension, asks nothing new.

- **What share of a pension goes on.** The second score has counted half since V20.3, and the real share can be all or nothing. Couples with a pension, an annuity or rent can now say: all, three quarters, half, none, another share, or not sure. Each partner has their own answer. &ldquo;Not sure&rdquo; is where it starts, still counts half and still says so, so a saved plan scores as before. Asked right after the pension on the short path and in the chapters, never required, and only where it can change a score. Results links to it (&ldquo;Say how much of your pension goes on&rdquo;) and, once answered, uses the real share in its sentences.
- **&ldquo;Which one fits my pension?&rdquo;** says what Texas teachers (TRS), the military, federal, company, and state or city plans offer. The military and the federal government name their share of the pension <em>before</em> the cost of the survivor benefit comes out, while Compass asks for what&rsquo;s paid, so the shares to type are 59% (not 55%), 56% (not 50%) and 61% for the older federal system (not 55%).
- **An answer belongs to the income it was given for.** Adding rent to a pension, or taking the pension out, asks again. So does rent that now lasts long enough to matter.
- **The amount and the choice go together.** Under each answer Compass says which amount belongs in the pension box, because a full pension typed with &ldquo;All of it&rdquo; makes both scores too good.
- **The optional details show both scores** for couples, and the one that moves the lower score most, up or down, comes first. Before, they were ranked by the first score only: for one made-up couple, cutting back after bad years is worth 2 points together and 44 to the partner left alone, and it was listed as a detail with little effect. A detail&rsquo;s own page shows both scores before and after.
- **The note after a change** names whichever of the two people&rsquo;s scores moved, and says when the lower score is now the other person&rsquo;s, or when a shorter plan means a score isn&rsquo;t shown any more. For a couple it sits right under the two scores.
- **The guess is named for either of you.** If the lower score rests on an answer but the other one still rests on our half, Results says so, because the true share could change which is lower. The list of changes says whose half it counts on.

**Under the hood:** `engine.js` is unchanged. It already took one share for each death it tests. The details take about 1.5 times as many scoring runs as before, in the background, so for a couple that list fills in later: about 35 to 40 seconds instead of 20 on the machine we measured. Both scores at the top, the suggested changes and &ldquo;Safe to spend&rdquo; are not slower.

**Known limits:** &ldquo;What your plan assumes&rdquo; still gives its points, and is ranked, by the score together, and says so. One answer covers a person&rsquo;s pension and their annuity or rent together. Compass can&rsquo;t work out how much smaller a pension gets when more of it goes on: it asks for the amount that goes with the choice. Income that would only start after the death is described as if it were already coming in. A pension that only promises a number of years counts as none. &ldquo;Update my numbers&rdquo; doesn&rsquo;t ask about the share. A plan that ends early still reads as strong, as in V20.10: nothing near the score says it stops at 80, say.

**Reviewed** in four rounds by seven independent reviewers (numbers; code; ease of use; then the fixes, three times). No score was wrong and nothing crashed in any round. Fixed from their findings: an answer about a pension could stay on when rent took its place; the guess note was missing for one of two people; an older open tab could drop the answer; a detail&rsquo;s preview could differ from what saving gave; the shares for military and federal pensions were of the wrong amount; how much smaller a pension gets was too narrow; &ldquo;Another share&rdquo; counted as an answer before a number was typed. The last small fixes were tested by running that reviewer&rsquo;s own checks again, not by a new reviewer. Looked at in Chrome&rsquo;s engine at phone, tablet and laptop sizes. Not checked: a real iPhone, Safari&rsquo;s engine, a screen reader.

**Tests:** 22 new checks. More than 1,200 made-up plans score the same as in V20.10 when nobody has answered.

## 20.10.0 &mdash; 2026-12-27

A couple now sees two scores on Results: one for the two of you together, and right under it one for the one who would be left. No plan&rsquo;s first score changes. A page for one person looks and works as before.

- **The second score** is the check that Results has shown since V20.3 as &ldquo;If you died at 80&rdquo;, moved up from the &ldquo;What if&rdquo; list. It has its own verdict word and color, says whose it is, and says in a sentence what that person would live on. When both cases are tested, it is the lower of the two, and the sentence gives the other one&rsquo;s score. With a pension it says beside the score that half of it is our guess at what goes on, because all or none can move this score by dozens of points. &ldquo;What the second score counts&rdquo; opens a page with both cases, what is assumed and what is left out.
- **One sentence for both.** &ldquo;You can likely retire as planned without changes&rdquo; is now only said when both scores allow it. With money to leave behind, the sentence says when it is that money, not the bills, that falls short.
- **Suggested changes show both scores** and sit right under them. The one that leaves the lower score highest comes first. A change is listed if it adds a point to either score. One that helps one score and costs the other is marked as a trade, with any verdict it would drop. One that would take the lower score down further is not offered, and isn&rsquo;t in &ldquo;All together&rdquo;. Before, a change was judged by the first score alone, so one worth 28 points to the partner left alone was never offered because it cost 2 on the other.
- **Who waits for Social Security** (you, your partner or both) is picked by the lower score too, so this suggestion can differ from V20.9&rsquo;s.
- **Try Changes** (on a laptop) shows the second score for what you&rsquo;re trying, and lists the same changes with both scores, one at a time and all together. When a change makes the other one of you the harder case, each person is compared with their own score.
- **After you add a detail,** the note above the score says what it did to both.
- **Lines about the first score say so.** &ldquo;Safe to spend together&rdquo;, the &ldquo;What if&rdquo; rows, the optional details and their points, and the opening screen.
- **A plan that stops before your partner reaches your plan-to age** says &ldquo;Together, until your partner is 79&rdquo; instead of &ldquo;if you both live long lives&rdquo;, and that the two scores cover different years.

**Under the hood:** `engine.js` is unchanged. Both scores and the changes are worked out in the background, so Results freezes for less time than before. If one of the new files is missing or an older one is still held by the browser, Results shows one score and the old list.

**Reviewed** in two rounds by five independent reviewers (numbers; code; ease of use; then both again, cold, on top of V20.9). No score was wrong in about 1,000 made-up couples. Fixed from their findings: a change that took the lower score down was offered as help; an old or missing file replaced Results with an error page; a detail someone opened waited behind the couple&rsquo;s list; a gain could be credited to the wrong one of the two; several sentences lower down spoke only for the two together. Looked at in Chrome&rsquo;s engine at phone, tablet and laptop sizes. Not checked: a real iPhone, Safari&rsquo;s engine.

**Known limits:** Compass doesn&rsquo;t ask what a pension pays the one left, so the second score counts on half. The optional details are still ranked, and give their points, by the first score only, though some can matter far more to the one left (cutting back after bad years, for one). &ldquo;Safe to spend&rdquo; is the amount for the two of you. The opening screen shows only the first score. Charts and the saved file have only the first score. The second score starts the death at 80, or later for someone older; there is no way to test another age. Phones can&rsquo;t try a change and undo it yet.

**Tests:** 21 new checks.

## 20.9.0 &mdash; 2026-12-27

Nine small fixes. No plan&rsquo;s score changes, and nothing new is asked.

- **Try Changes keeps what you were trying.** Looking at Results, My numbers or Charts no longer loses it. It goes when you use it, reset it, load a file or start a new plan, when the plan changes in another tab, and when the plan&rsquo;s ages or number of people change, or the sample gets its first number of yours. If the plan&rsquo;s own figure for a dial changes, that dial alone goes. It is held in memory only: closing or reloading the page loses it.
- **A partner with no pay stops when you do.** Taking &ldquo;retire 2 years later&rdquo; used to end in &ldquo;Check this setting&rdquo;, because only your date moved. When a partner has no pay and the two dates match, both now move, on the dial, the suggested move, the card and &ldquo;All together&rdquo;. The card names both ages and Try Changes says what happened. **So the points on &ldquo;retire later&rdquo; can change for these couples** (usually by none or a few, nearly always up); they are now the points you get. Typing the age in the eight chapters still moves one date, and the note says which age to set.
- **A yearly rent on the short path** was already questioned from $5,000 to $20,000. A larger one, which the box refuses, now says to divide it by 12, as in the chapters.
- **$0 typed over our $0** of property tax and insurance counts as entered, and the &ldquo;Example&rdquo; tag goes. Typing and then pressing Escape doesn&rsquo;t.
- **State tax takes two decimals** (4.95%). A rate with one decimal looks and scores as it did.
- **The score and the sentences agree.** The score rounds down and the sentences rounded to the nearest, so a 68 could say 69%. The sentences now follow the score, and what goes unpaid is the rest of 100. &ldquo;Used up savings&rdquo; rounds the same way as what goes unpaid.
- **The &ldquo;i&rdquo; buttons** look the same and have a 44-pixel area to tap.
- **Small green text** is darker, for contrast. Large green text and the score&rsquo;s color stay.
- **With browser storage blocked,** a hidden error stopped the last lines of `engine.js` from loading. Those lines belong to the old page, so nothing visible was broken.

**Under the hood:** one line of `engine.js` changed (it catches that error). No math changed.

**Reviewed** in two rounds by four independent reviewers (numbers and saved plans; code and data; first use and accessibility). Fixed from their findings: a plan arriving from another tab could show the old plan&rsquo;s dial as something being tried; a dropped dial could come back; the line &ldquo;What you were already trying is still on&rdquo; showed when it wasn&rsquo;t true; &ldquo;Used up savings&rdquo; could read one point under what goes unpaid; Escape counted as typing. The second round found nothing serious in those fixes; two lines it tightened were tested, not reviewed again. Not checked: a real iPhone, Safari&rsquo;s engine.

**Known limits:** when &ldquo;retire later&rdquo; takes you past the age where the Rule of 55 starts to apply, the &ldquo;All together&rdquo; bar can read a few points lower than the plan you&rsquo;d get. When you have no pay and your partner does, &ldquo;retire later&rdquo; still moves only your date and can bring up the note. A comma typed as a decimal point in state tax is not understood (0,5 becomes 5). The &ldquo;i&rdquo; buttons don&rsquo;t tell a screen reader whether they are open, and Escape doesn&rsquo;t close them. Cream text on the green bars of the paycheck chart is just under the contrast line. All of these are the same in V20.8.

**Tests:** 17 new checks, and one V20.2 check updated for where the draft now lives.

## 20.8.0 &mdash; 2026-12-27

Four typing mistakes that could skew a score with nothing said now get a question. No plan&rsquo;s score changes, and a plan with ordinary numbers is asked nothing new.

- **A home with no house payment and $0 a year for property tax and insurance.** Compass asks whether it&rsquo;s really $0: under the box, on Results for saved plans, and before Next on the short path. &ldquo;Yes, it&rsquo;s $0&rdquo; settles it. The $0 a new plan starts with is our example, and is listed as one, not questioned. The same goes for our example pension. On the short path, &ldquo;They&rsquo;re right for me&rdquo; no longer accepts that $0 along with the other examples. On Results the same button does, and the question then shows there.
- **A year&rsquo;s house payment in the monthly box.** From $5,000 up, the same question as for rent: one tap uses a twelfth of it, one says the monthly amount is right. The box stops at $20,000, so a larger yearly payment is refused as before, and now says to divide it by 12.
- **A month&rsquo;s pay in the yearly box.** The short path already asked, for amounts from $200 to $9,999. The eight chapters, Results and Update my numbers now ask too, for each partner.
- **A large monthly pension in the yearly box.** The question used to stop at $5,500. Above that, up to $16,666 (twelve times more is past the box&rsquo;s limit), it is asked only when the plan shows a career that pays a pension that size: health cover from the military or a teacher or government career, a job outside Social Security, or no Social Security of their own. Except for the military, it is not asked when twelve times the amount would be more than that person&rsquo;s pay, if they have pay of $10,000 or more. With none of those signs there is no question, only a line under the box: &ldquo;$6,800 a year is about $567 a month.&rdquo;

**Why the pension question isn&rsquo;t simply asked up to a higher amount:** the amount alone can&rsquo;t tell. About 3 in 10 people with a pension really get $5,500 to $16,666 a year (Social Security Administration, Income of the Population 55 or Older, 2014, table 6.A1), and every one of them would be asked. With the rule above the most it could reach is about 1 in 10, those with a small government pension, and only if their plan also shows one of the signs and enough pay.

**Clearer words, on every question of this kind.** They say the box is yearly, ask about &ldquo;the&rdquo; monthly amount (a partner&rsquo;s isn&rsquo;t &ldquo;yours&rdquo;), and beside Next they name the box. Notes on Results name the page the box is on. Update my numbers says &ldquo;per year&rdquo; beside pay.

**Once is enough.** An answer is remembered as before, and an answer given in another tab counts. An amount set by &ldquo;Yes&rdquo; is never questioned in turn: a real $800 a month became $9,600 a year, which looked like a month&rsquo;s pay again (V20.7 did this on the short path, for small amounts). For a house payment, pay, and a pension above $5,500, it also covers amounts within a quarter of the one confirmed, so a raise doesn&rsquo;t bring the question back. Loading a file or starting a new plan does.

**Plans already finished** are never held up at Next by the new questions; Results asks. A V20.7 plan whose owner already said $0 of tax and insurance is right is asked once more, because that answer wasn&rsquo;t kept in a way that can be told apart.

**Known limits:** a large monthly pension in a plan with none of those signs gets only that line. Pay typed for two weeks isn&rsquo;t recognized as such: the question only offers a month. A month&rsquo;s pay of $10,000 or more, or a yearly house payment under $5,000, gets no question. A real monthly house payment of $5,000 or more is asked about once.

**Under the hood:** `engine.js` and the scoring are unchanged.

**Reviewed** in three rounds by four independent reviewers. Fixed from their findings: a corrected monthly pension that was questioned again, so that a second Yes stored twelve times too much; our own $12,000 example pension being questioned; plans finished in V20.7 being held at Next; an answer given in an update that was then abandoned; an answer that another open tab didn&rsquo;t see; an update that went quiet about an amount typed over our example; and the wording above. That last fix was tested with the reviewer&rsquo;s own checks, not reviewed again. Not checked: a real iPhone, Safari&rsquo;s engine.

**Tests:** 23 new checks, and one V20.7 check updated for the new wording.

## 20.7.0 &mdash; 2026-12-27

A shorter start. A new plan is five short steps instead of eight chapters: 19 questions for one person and about 30 for two. After the score, Compass offers the details it skipped, each with the points it would move your own score, and lists every number it filled in for you. No saved plan changes score.

**The short path**
- Five steps: about you, work and savings, spending and home, health costs, income you can count on. They write the same settings as the chapters, with the same limits.
- Next waits only for questions with no fair guess: who covers your health before 65, whether the house payment includes tax and insurance, whether there&rsquo;s a pension, whether your state taxes retirement income, and what your home and everyday life cost, while those boxes still hold our example. What it&rsquo;s waiting for, with its answers, shows right above the button. Pensions, state tax and health take &ldquo;Not sure&rdquo;.
- A month&rsquo;s pay or spending typed in a yearly box is questioned, as Social Security and pensions already were. Results asks about spending too, saved plans included: only amounts under $10,000 a year, and once.
- A partner with no pay isn&rsquo;t asked when they stop work. Compass uses their age in the year you stop, which it already advised.

**After the score**
- **Want to sharpen your score?** Up to 14 optional details, biggest first, up or down: part-time work, spending less later, money an employer adds, a different Medicare plan and so on. Each opens on its own page with your score now and with the change, before anything is added. Under 3 points, it says you can skip it.
- **What we filled in for you** lists what Compass assumed (how long the plan lasts, prices, returns, taxes), what one step either way would do, and that a nursing home isn&rsquo;t counted.
- After any change, one line says what the score went from and to, with Undo and a way to put it back.
- A number a box refused is repeated beside Next, even when other boxes were filled in after it.
- While a new plan still holds our example numbers, the note that says so sits above the score, and questions nobody answered are named one by one. &ldquo;They&rsquo;re right for me&rdquo; no longer answers them.

**Every setting** is still there: the eight chapters, one tap away on a phone and a laptop, with the same answers. Plans saved before this version, and files from older ones, open on the chapters. Either view can be switched at any time.

**Under the hood:** the points are worked out in the background by the same scoring the page uses. `engine.js` is unchanged, and so are the defaults and every limit.

**Known limits:** the points for each detail are for that one detail; two together can move the score more or less than their sum. While one of you still works and earns more than the bills, extra income such as a pension doesn&rsquo;t change the score, because leftover pay isn&rsquo;t added to savings (as before). The short path doesn&rsquo;t ask about these, and Results lists them: money an employer adds, how savings are invested, a job that skips Social Security tax. V20.6 opens a plan made here with the same answers and score.

**Also:** the &ldquo;Sample plan&rdquo; tag no longer touches the words beside it on a laptop.

**Reviewed** in three rounds by independent reviewers (numbers and saved plans; code and data safety; first-time use on a phone and a laptop). More than 160 saved plans opened side by side with V20.6 kept their answers and score. Fixed from their findings: a list of points that stopped filling in when a detail was opened early, a button a laptop couldn&rsquo;t press, a month&rsquo;s spending typed in the yearly box scoring 100 with no word, a first score built on our example spending, and questions marked answered that nobody answered. The last few small fixes came after the final round and were tested but not reviewed again.

**Tests:** 18 new checks.

## 20.6.0 &mdash; 2026-12-26

Four small fixes. No plan&rsquo;s score changes, and no new required questions.

- **State income tax is on Results.** A new plan starts at 0%, and nothing said so. &ldquo;Your plan at a glance&rdquo; now has a line: None, right for states without one, like Texas, and where to add a rate if your state taxes retirement income (some with an income tax don&rsquo;t). With a rate entered, the line shows it. It is information, not a warning.
- **A yearly rent in the monthly box is questioned.** From $5,000 up, Compass asks under the box, with one tap to use a twelfth of it and one to say the monthly amount is right. Results asks too, saved plans included, until it&rsquo;s answered. The box stops at $20,000, so a larger yearly rent is refused as before, and now says to divide it by 12.
- **&ldquo;Change these&rdquo; under Your health costs opens at the top of the healthcare questions, heading included, or at the coverage question while that is still open.** It used to open partway down them. The same goes for any link to a box taller than the screen.
- **&ldquo;Publish as your new plan&rdquo; is now &ldquo;Use this as my plan&rdquo;,** and the three sentences that spoke of publishing say the same. The plan never left the browser, and still doesn&rsquo;t.

**Known limits:** a real monthly rent of $5,000 or more gets the question once. After &ldquo;No, that&rsquo;s the monthly amount&rdquo; it comes back only for a rent more than a quarter away from that one, or when a plan is started new or loaded from a file. A yearly rent under $5,000 isn&rsquo;t questioned.

**Also:** a red &ldquo;that number wasn&rsquo;t kept&rdquo; message goes away when a tap under the box sets the amount. It used to stay.

**Still open:** a yearly house payment typed in the monthly box gets no question, and the state tax rate box takes one decimal, though some states&rsquo; rates have two.

**Tests:** 9 new checks, and one V20.5 check updated for the new landing rule.

## 20.5.0 &mdash; 2026-12-26

A health cost for each partner, worked out from the plan that will cover them. No saved plan changes score by itself.

**The question**
- Compass used to put one amount on both partners before 65, starting at $8,000, whoever covered them. The real cost runs from under $1,000 a year (a military retirement) to about $20,000 (buying a plan at full price).
- When someone stops work before 65, Spending asks who will cover them: your plan, your partner&rsquo;s, one you&rsquo;ll buy, one each, or not sure. A second tap says what kind it is: military, teacher or government, a job, or bought. Each person then gets their own cost, before 65 and from 65.
- Someone who works to 65 is asked nothing new. A new plan that stops earlier isn&rsquo;t held up by the question: until it&rsquo;s answered the full price is counted, and Results says so.
- Any amount can be replaced with your own. &ldquo;Adjust it for your health&rdquo; is optional: less, typical or more care, and the coverage expected from 65.

**What it works out, year by year**
- **Texas teacher plans follow the teacher&rsquo;s age.** The price of adding a spouse drops when the teacher turns 65, not when the spouse does, so the spouse&rsquo;s cost can go up at their own 65 and down later.
- **A job&rsquo;s plan ends when that person stops working.** After that, Compass counts buying one. The partner of a teacher who is still working is on the school plan until the teacher retires, at the price most Texas districts charge: about $10,200 a year to add a spouse, before any bills.
- **Buying a plan costs more each year of age:** about $18,800 at 60 and $20,700 at 64, premium and typical bills.
- **Help with the premium is never counted unless you ask for it,** at an income you type. One dollar over the limit ($63,840 for one person, $86,560 for two) ends all of it, and the screen says so. Results also says when the plan&rsquo;s own pay, withdrawals and gains come to more than the income typed for that help.

**Results and Try Changes**
- &ldquo;Your health costs&rdquo; shows each person&rsquo;s cost by age, and says when help with the premium is counted.
- Try Changes says when an earlier retirement age brings in the full price of insurance.
- &ldquo;If your health costs run high&rdquo; joins the What if&hellip; rows. It never changes the score.

**Plans already saved** keep their amounts and their score until the question is answered. A plan still holding the old $8,000 example with someone stopping before 65 gets one note on Results, with a button to answer and one that says $8,000 is right. A plan that was begun as new in V20.3 or V20.4 and still has everyone working to 65 is asked if someone&rsquo;s age is later moved below 65, instead of being given $8,000. After answering, &ldquo;Put them back&rdquo; restores the old amounts until Compass is closed.

**Moved:** Healthcare inflation is now under Fine-tuning, with the other market assumptions.

**Scores that can change:** only a plan whose owner answers the question or changes an amount, and new plans that stop work before 65. The built-in sample still scores 38. `engine.js` reads a yearly health cost for each person when the adapter gives one; without it, the math is identical.

**Known limits:** the bills for less, more and high-cost years are our estimates, and so is the price of adding a spouse to an ordinary job plan. Teacher prices are Texas&rsquo;s; other states and government plans vary a lot, and big Texas districts with their own plan can charge much less to add a spouse to a working teacher&rsquo;s. Marketplace prices are the national average and don&rsquo;t cover the extra charge for tobacco. Premium help follows the 2027 rules in every later year. A nursing home or long-term help at home isn&rsquo;t counted. If V20.4 is ever restored, an answered plan opens there with the average of the two people&rsquo;s costs. V20.4 drops the answers when it saves, but this browser keeps them beside the plan, so they come back in V20.5 unless a health amount, someone&rsquo;s age or who is in the plan was changed in between. A file saved in V20.4 doesn&rsquo;t carry them.

**Reviewed** before release by independent reviewers (numbers and saved plans; code and data safety; everyday use), and the fixes by fresh ones. They worked out 18 households by hand and compared 10,000 saved plans; both matched. Fixed from their findings: a crash for a plan that ends before a younger partner stops work, answers lost to a tab still open on V20.4, an &ldquo;All together&rdquo; bar on Try Changes that used old health costs, help with the premium counted at an income nobody typed, a partner added later being given $8,000 without a question, a confirmed $8,000 carried into the next plan, and a working teacher&rsquo;s plan priced far too low. The last few small fixes (the premium-help note counting gains, a confirmed $8,000 cleared when a file is loaded, one sentence on Try Changes) came after the final reviewer called it ready and were tested but not reviewed again. Not checked: Safari&rsquo;s engine, a real iPhone.

**Tests:** 39 new checks.

## 20.4.0 &mdash; 2026-12-25

A realistic health cost after 65, the house payment the way people know it, and small fixes from the December 25 assessment. No saved plan changes score.

**Health costs after 65**
- **The starting figure is $3,600 a person a year, not $2,513.** The old one was the basic Medicare premium alone. The new one is about what a typical person on Medicare Advantage pays: that premium ($2,513), the average plan premium for 2027 ($144, Medicare), and about $900 of copays, drugs and dental (a Wharton study&rsquo;s $800 median in 2024 dollars, brought forward). The $900 comes from a median, because a few very large bills pull an average up.
- Its box is marked as an example. Leaving it alone is fine: it never makes a finished plan look unfinished, because a typical plan gets no new required questions.
- One optional tap sets $6,800, about what a typical person with a Medigap supplement pays, worked out the same way: $2,513, about $2,970 for a Plan G supplement (KFF), $432 for a drug plan (Medicare) and the same $900. The study&rsquo;s own totals, $4,400 and $6,400 in 2024 dollars, use premiums from 2020.
- &ldquo;Adjust it for the care you expect&rdquo; opens a short guide: what to add for a supplement, an ongoing condition, costly medicines or dental and hearing, when to go lower, and what to leave out. It asks nothing.
- A saved plan still holding $2,513 or $2,435 keeps it, and Results says what it leaves out until you change it or say it&rsquo;s right.

**Entering numbers**
- **House payment.** The box asks for the full monthly payment, then whether it includes property tax and insurance. If it does, Compass takes them out, because the loan ends and they don&rsquo;t, and a line under the box shows the split. The second question appears only when there is a payment.
- Results asks when that question is unanswered, when a home with a mortgage has $0 for tax and insurance (saved plans too), or when they come to more than the whole payment.
- The age the mortgage is paid off is marked as an example until it&rsquo;s set.
- A pension that looks monthly is questioned, with one tap to fix it, in My numbers, in Update my numbers and on Results. Same range as Social Security: $200 to $5,500. &ldquo;No, that&rsquo;s the yearly amount&rdquo; clears it for good, for both; it comes back only if the amount changes.
- Update my numbers says to raise both the payment and the yearly cost when tax and insurance are inside the payment. Raising one alone would shrink the loan.
- Someone past the age their mortgage was to be paid off gets one note about it, not two that disagree.
- The Social Security boxes ask for the amount before Medicare premiums come out, because those are part of health costs.
- People who have already retired are told on the opening screen that Compass can&rsquo;t model them yet, and again if a retirement age is refused for being in the past.

**Saving and loading**
- Save on Try Changes saves the changes on screen and says the plan here is still the old one. It used to save the old plan while showing the new score.
- Load asks before it replaces a plan of your own, and offers to save yours first. A plan identical to yours, or the untouched sample, needs no question. While changes are being tried, the plan and the changes can each be saved first.
- A tap on Load could, rarely, do nothing, because the browser was free to throw the file picker away. It can&rsquo;t now.
- The Load question can be read and used on an enlarged phone, keeps the keyboard inside it, and closes with Escape from anywhere.

**Reading results**
- &ldquo;Safe to spend&rdquo; says it doesn&rsquo;t count housing and health costs.
- Amounts are no longer cut off when the page is enlarged: at 200% on a phone, $520,000 read &ldquo;$5&rdquo;. The number shrinks a little, then moves above its buttons. An amount in the paycheck bar shows whole or not at all, and the key lists them all.

**Scores that can change:** the built-in sample goes from 44 to 38, only because of its health cost. No saved plan of your own changes by itself; it changes only when you answer the new house question or change an amount. Checked with 20,035 plans (9,065 with a mortgage): identical inputs to the math in V20.3 and V20.4, except the sample. Of the 35 test plans, only the sample moved. `engine.js` is unchanged.

**Known limits:** a typical year is not a bad one: about 1 in 10 people pay $9,000 or more, so $3,600 can run low over a long retirement, and it is too low for someone with a supplement. The $900 part is an estimate. If V20.3 is ever restored, a V20.4 plan whose payment includes tax and insurance would count them twice until the mortgage ends, which lowers its score, and V20.3 drops the answer when it saves; back in V20.4, Results asks the question again. A real yearly pension under $5,500 gets the question too, once; a monthly amount above $5,500 doesn&rsquo;t. Right after a release, a phone holding one old file may need a reload; the plan is kept.

**Reviewed** before release by two independent reviewers (numbers and saved plans; ease of use). Neither found anything that had to stop it. Their findings were fixed and tested, but they didn&rsquo;t review the fixes. Left for later: a paid-off home with $0 for tax and insurance gets no note, and small green status text is slightly under the contrast guideline (both already in V20.3).

**Tests:** 24 new checks.

## 20.3.0 &mdash; 2026-12-25

Numbers you can trust: Compass says which numbers are still its examples, stops when it refuses one, and shows couples what happens when one of them dies.

**Scores that can change**
- **New plans cover the younger partner.** A plan used to end on your birthday, even if your partner was 12 years younger. New plans run until the younger of you reaches the plan-to age. Plans already saved keep their length, with a button on Results to turn this on. Adding a partner to an older single plan covers them too. It usually lowers the score.
- **Pension, annuity or rental income entered to the end of your plan** carries on when the plan runs longer to cover a partner.
- **The spousal benefit is automatic.** Social Security pays it to anyone who qualifies, so the switch is gone. A line under the box says how much is added and to whom.
- **Required withdrawals while someone still works.** If the bills don&rsquo;t need the money, it now goes back into savings, less the tax it caused. It used to vanish.
- **&ldquo;Assume higher future tax rates&rdquo;** uses the official 2018 table brought up to today&rsquo;s dollars, with its personal exemptions. It was overcharging: $24,883 on a $150,000 joint income, now $18,958.
- **The built-in sample goes from 50 to 44**, only because it now covers the partner two more years.
- Every other plan scores exactly as in V20.2: 34 of the 35 test plans (the other is the sample), and 423 of 423 random plans that none of the above applies to. A saved plan that is affected gets a note on Results, once.

**Results**
- **What if&hellip;** Two rows that never change the score. If one of you died at 80: the harder case is shown, and the other keeps the bigger Social Security check and half of any pension, spends 20% less, and is followed to the plan-to age. When that covers more or fewer years than the main score, the row says so instead of comparing them. If Social Security is cut: every check is 22% smaller from 2033, about what its trustees expect if Congress does nothing.
- &ldquo;Wait until 70&rdquo; tests you, your partner and both, and suggests whichever helps most. It used to tell a partner living on the spousal benefit to wait, which can&rsquo;t raise their check.
- The plan length says when it ends for each of you, and that it assumes you both live that long. An age past your plan-to age always comes with your partner&rsquo;s age that year.
- &ldquo;All together&rdquo; leaves out waiting for Social Security when waiting would cost points.
- &ldquo;What&rsquo;s behind this score?&rdquo; warns when the plan spends pre-tax savings while their owner is still working before 60. A 401(k) at a current job usually can&rsquo;t be used then.

**Entering numbers**
- In a new plan, boxes still holding Compass&rsquo;s example are marked, and Results lists them until you type your own or say they&rsquo;re right. The chapter list says how many are left.
- **Adding a partner to a saved plan marks the partner&rsquo;s boxes too.** Before, the example partner&rsquo;s savings, pay and Social Security counted as real: one plan went from 14 to 99.
- A plan that still holds examples opens with &ldquo;Keep going&rdquo; and names what&rsquo;s left, instead of a score built on them. A saved file remembers which boxes those are.
- A number Compass refuses stops you once, with the reason brought into view. It used to slip back to the old number as you moved on.
- A Social Security amount that looks monthly is questioned, with one tap to fix it.
- Everyday spending can go down to $10,000 (was $40,000).
- If the browser can&rsquo;t store the plan, the header says &ldquo;Not saved in this browser&rdquo;.
- Clearer help on stock and bond returns (enter a plain average), partner benefits, pensions that start before anyone retires, and higher tax rates.

**Tried and changed before release:** covering the younger partner on every saved plan (it doubled up for people who had already typed a later age, 76 to 56 in one plan), and saving a required withdrawal before its tax (it could make quitting a small job look better than keeping it).

**Found by two independent reviews of the finished build, and fixed before release:** the &ldquo;one of you died&rdquo; row overpaid a survivor under 67, underpaid the survivor of someone who claimed while still working, stopped following a younger survivor too early (98 where 82 was right), and dropped rental or annuity income to $0; some saved plans changed score without a note; a new partner&rsquo;s example numbers counted as real; Next could seem to do nothing; moving a half-finished plan by file dropped its example marks.

**Known limits:** spousal and survivor benefits assume you&rsquo;re married. If V20.2 is ever restored, couples who started their plan in V20.3 would need its spousal switch turned on. The &ldquo;died at 80&rdquo; row uses age 80, not your odds of dying then. The trustees expect deeper cuts later in the century than the 22% tested. Quitting work in your 70s still scored more than a point better than staying in 1 of 200 random couples (4 in V20.2), by up to 3 points.

**Tests:** 43 new checks. Expected dollars are worked out by hand from published rules.

## 20.2.0 &mdash; 2026-12-24

Two corrections to the math, advice that can always be followed, and tabs that look like tabs. Built from the December 15 audit&rsquo;s open findings and a December 24 bug hunt.

**Scores that can change**
- **Roth conversions before retirement now cost something.** The extra tax used to be charged to a paycheck and never left your savings, so early conversions looked free. It now comes out of savings: taxable first, then pre-tax (with the 10% penalty if that person is under 59&frac12;), then Roth. &ldquo;What&rsquo;s behind this score?&rdquo; says how much a year. In the audit&rsquo;s test plan, converting $60,000 a year from 50 to 61 scored 60 against 52 without converting; it now scores 43.
- **Spousal benefit.** When the lower earner waits past 67, Social Security subtracts the credits for waiting from the spousal top-up. Compass paid both. The audit&rsquo;s test couple drops from $82,620 to $78,300 a year.
- Every plan without early Roth conversions or a spousal benefit claimed late scores exactly as in V20.1. All 35 test plans are identical, and so were 107 random ones.

**Advice**
- &ldquo;Wait until 70 for Social Security&rdquo; is only offered to someone who hasn&rsquo;t started. Try Changes shows &ldquo;Already started&rdquo; in place of the dial.
- When no move adds a point, the message fits the score. A plan scoring 0 used to be told it was &ldquo;already at the top of the range&rdquo;.
- With a legacy goal, the verdict sentence no longer overstates how often bills go unpaid.

**Settings that were silently ignored**
- A mortgage, part-time income or Roth conversion whose ages are already behind you now gets a note under the box and on Results. A 72-year-old&rsquo;s $3,000 mortgage was left out because the payoff age starts at 70.
- A monthly figure typed into the yearly tax and insurance box is questioned: a note under $3,000 a year, and on Results under $1,800.
- A partner (or you) with no pay: the note says to use their age the year you retire, because household retirement spending starts when either person retires.
- An older partner&rsquo;s lifelong income can now run to the end of the plan.

**Results and Charts**
- The income chart draws what each source really paid. The portfolio band includes money withdrawn for taxes and stops when savings run out; unpaid bills are their own band.
- In the year table, years when one partner still works and earns more than the bills are marked &#10003;* and explained, instead of looking like an error.
- The monthly paycheck names a windfall when that is what pays the first retired year.
- The monthly paycheck says it is in that year&rsquo;s dollars and gives today&rsquo;s. If the plan can&rsquo;t cover that year, it says how much of the need it can pay.
- The runway is never negative. The last age on the charts is no longer cut off.
- Clearer labels: the windfall is the actual amount you expect, a partner&rsquo;s pension uses their age, health costs are per person, and Results no longer calls Social Security &ldquo;certain&rdquo; or says it comes first in years before it starts.

**Getting around**
- &ldquo;Step 1&rdquo; and &ldquo;Step 2&rdquo; are replaced by outlined 44-pixel tabs with the same names on phone and desktop: My numbers, Results, Try Changes, Charts (the last two on larger screens). &ldquo;Input Data&rdquo; is now &ldquo;My numbers&rdquo; everywhere.
- Once you&rsquo;ve seen your results, every chapter has a &ldquo;See results&rdquo; button. Someone entering a first plan sees only Next. Save moved to the header.

**Boxes and saving**
- Amounts are no longer cut off on a sideways phone or an upright tablet.
- Contribution and match rates take decimals, such as 4.5% or 8.25%.
- + never lowers a balance above the box&rsquo;s limit, and balances can be typed up to $20 million.
- Turning the phone keeps a number you were typing.
- Two open tabs no longer overwrite each other: each picks up the other&rsquo;s changes.
- Load on Try Changes brings in the whole new plan. Dials you haven&rsquo;t moved always show the current plan&rsquo;s figures.
- Start over checks for a plan saved by another tab, and asks first.
- &ldquo;Saved to a file&rdquo; is right wherever you saved from. &ldquo;Taxable (joint)&rdquo; is just &ldquo;Taxable&rdquo; for one person.

**Tried and taken out before release:** saving the pay left over while one partner still works. An independent review found it could make quitting early look better than working: in one plan, a partner leaving a $30,000 job at 51 took the score from 27 to 99. Everyday spending isn&rsquo;t counted until someone retires, so that pay isn&rsquo;t really spare. It stays out of savings, as in V20.1.

**Still open:** if a browser&rsquo;s storage is full, the app can say &ldquo;Auto-saved&rdquo; when the last change wasn&rsquo;t stored (already true in V20.1).

**Still open from December 15:** plans end on your birthday rather than a younger partner&rsquo;s; one-earner couples must find the spousal switch; which average the stock return box wants; a Social Security cut test; income while both partners still work isn&rsquo;t counted; drawing on a current employer&rsquo;s 401(k); survivor assumptions; the 2018 tax table behind &ldquo;higher future tax rates&rdquo;; the $40,000 spending minimum.

**Tests:** 26 new checks. Expected dollars are worked out by hand from the published 2027 figures.

## 20.1.0 &mdash; 2026-12-21

The yearly figures refresh: every tax, 401(k), Social Security and Medicare figure is now the official 2027 one. No formula changed.

**2027 figures** (checked against IRS Rev. Proc. 2026-35 and Notice 2026-66, the Social Security Administration&rsquo;s October 26 notice, and Medicare&rsquo;s November 17 fact sheet)
- Federal tax: standard deduction $16,600 single, $33,200 joint; extra deduction at 65 $2,100 single, $1,700 each joint; new bracket and capital-gains lines.
- Work plans: employee limit $25,500, catch-up $8,500 ($11,750 at 60&ndash;63), overall limit $75,000, pay limit $375,000, Roth catch-up wage line $155,000.
- Social Security: taxable pay cap $192,300, earnings limit before 67 $25,560.
- Medicare: income lines from $112,000 single and $224,000 joint; surcharges $99.10 to $598.80 a month.
- Plans now start in 2027, so the extra senior deduction (which ends after 2028) covers two plan years, not three.
- Effect on the 35 test plans: scores stay the same or rise by 1 point, no verdict changes, and safe-to-spend rises by $1,000 in five plans. Most of that gain is timing: these plans meet 2027 tax lines with costs still typed in last year&rsquo;s dollars, and it mostly goes away once every amount is brought up to date.

**Yearly reminder**
- From January 1, the opening screen says &ldquo;It&rsquo;s 2027. Time for your yearly update.&rdquo; until you finish &ldquo;Update my numbers&rdquo; or tap &ldquo;Already done this year&rdquo;. Opening the plan, or editing one box, doesn&rsquo;t count as done.
- It is kept in this browser only, never in your plan or a saved file, and it never changes a score.
- If the calendar passes the year of Compass&rsquo;s own figures, the opening screen says scores may be slightly off until it&rsquo;s updated.

**Wording**
- Social Security now says which figure to enter (the monthly amount at 67, times 12) and warns that a statement assumes you keep working at your current pay until 67. It is in the help text, in the Guaranteed income chapter, which used to call the statement &ldquo;exact&rdquo;, and in &ldquo;Update my numbers&rdquo;.
- The end of &ldquo;Update my numbers&rdquo; reminds you to raise costs you set last year, and says to choose Yes to do it. A fixed mortgage payment stays the same.
- An after-65 health cost below the Medicare Part B premium ($2,513 a person a year) now gets a note. Before, only $0 did.

**Fixed: help bubbles cut off on phones**
- Tapping an &ldquo;i&rdquo; opened the bubble rightward from the icon even when there was no room. On a 375-pixel phone 61 of the 83 bubbles lost their right side, including the Social Security one above. They now slide left to fit, at every screen size.

**Sample plan and saved plans**
- The sample&rsquo;s after-65 health cost moves from $2,435 to $2,513. A stored sample nobody edited moves with it, once, and is still recognized as the sample. Plans you made keep the amount you entered, and a plan file opens exactly as it was saved.
- A stored plan that can&rsquo;t be opened is now left alone. Before, the app fell back to the sample and saved it over the plan.
- V20.0 can open V20.1 plans.

**Independent review:** a separate Claude reviewer looked up every 2027 figure itself (no mismatches) and reported nine findings. Eight are fixed or disclosed here; the ninth, bringing the &ldquo;higher future tax rates&rdquo; table up from 2018 dollars, is disclosed in the README and stays on the list.

**Tests:** 18 new checks, and 55 that were tied to 2026 figures now use 2027 values, with every changed result logged. With the 2026 figures put back, this release passes all 338 of V20.0&rsquo;s original checks and gives identical results on all 35 test plans.

## 20.0.0 &mdash; 2026-12-12 (released)

RC3 `f094daf` published unchanged as V20.0 (`main` `6c6755a`, PR #6). See the RC1&ndash;RC3 entries below for the full change list.

## 20.0.0-rc3 &mdash; 2026-12-12 (release candidate, not deployed)

Narrow correction of the three findings Codex left open in its round 3 review of RC2 (PR #5). Built on RC2 530d959, which stays as a checkpoint. Display layer only: no change to `engine.js`, the adapter, scores, verdicts or any safe-to-spend figure.

- **Limits at the $2,000,000 ceiling (RC1-04).** When one or both spending limits stop at the ceiling and the difference can&rsquo;t be proven to be 5% or more, the &ldquo;What could change your result&rdquo; rows now say the effect is unknown and that the check stops at $2,000,000. They no longer say &ldquo;barely changes&rdquo;. This covers all three checks (Roth at the recommended budget, Roth, Rule of 55) and both directions. When either figure is capped, the Glance safe-to-spend note no longer calls it &ldquo;the most you can spend&rdquo;.
- **No &ldquo;savings build&rdquo; claim (RC1-08).** A $0-start plan that ended with savings was told that &ldquo;leftover income is saved each year, so savings build over time&rdquo;, even when a windfall was being drawn down. That sentence is removed from both Results details and the Charts outcome line. The starting $0 row and the coverage facts remain.
- **&ldquo;Adds up&rdquo; check (RC1-07).** A row ending at $0 no longer gets a one-sided pass: a row that drew $4,000 more than it had now fails. Across all 35 fixtures, every real $0 row reconciles to within $0.00000001, so the plain $2 tolerance applies to every row. The F3e reconciliation test is now two-sided for $0 rows as well.

**Tests:** 5 new checks in `tests/rc3-corrections.test.js`, each built from Codex&rsquo;s reproduction. One RC1 test tightened (`rc1-cashflow`). 338/338 pass and the 32 golden pins are unchanged.

## 20.0.0-rc2 — 2026-12-12 (release candidate, not deployed)

Corrections from Codex&rsquo;s independent RC1 review (PR #5, rounds 1&ndash;2, findings RC1-01 to RC1-13). Built on RC1 578b80f; production stays on 19.22 until release approval. No change to `engine.js` or to the scoring rule.

**Figures you can trust**
- Safe to spend shows the exact confirmed amount everywhere ($1,137,000/yr, not $1.14M, which failed the 90% test). The search now tests its $2,000,000 ceiling itself; a figure at the ceiling reads &ldquo;at least $2,000,000&rdquo;, and no percentage change is ever worked out from two &ldquo;at least&rdquo; figures. (RC1-04, Cris decision)
- When the entered budget uses no Roth money before 59&frac12; but the recommended one does, Results says so and shows the effect at the recommended amount, with the two budgets named apart. (RC1-01)
- The 3-point &ldquo;what if&rdquo; trigger and its priority use the exact difference: 96.8% &rarr; 99.4% is 2.6 points and no longer counts as 3. (RC1-13, Cris decision)
- A background check that fails ends in &ldquo;Not available&rdquo;, not an endless &ldquo;Confirming&hellip;&rdquo;; figures confirmed before the failure stay. (RC1-10)

**Wording**
- Automatic cuts are described as happening (&ldquo;reduced spending in 85% of simulations&rdquo;), not as something the plan &ldquo;relies on&rdquo;; details show the same markets with and without adjustments side by side. (RC1-02)
- With a legacy goal, Charts, the score tooltip and the safe-to-spend explanation all name the combined result. (RC1-05)
- A plan that starts with no savings gets factual statements only: no credit to guaranteed income and no &ldquo;reserve builds&rdquo; unless the results show it. (RC1-08)
- Every year spent below plan counts, however small the cut, and $0-planned years never do. Case 05&rsquo;s median goes from 15 to 16 years. (RC1-06, Cris decision)
- In Today&rsquo;s dollars the &ldquo;Adds up&rdquo; column says it checks future dollars and explains the inflation gap; a $0 ending balance no longer skips the cash check. (RC1-07, Cris decision)
- Charts and Try Changes show V20.0; the market-view notes use the real simulation count. (RC1-11)

**Saved plans and early access**
- An explicit $0 post-65 health cost on a current plan is kept; only an untouched V19.22 sample (which never had the V20 settings) is upgraded. (RC1-03)
- Employer pre-tax contributions count when deciding whether to ask the Rule of 55 question, for both partners. It still only asks. (RC1-09)

**Public repo**
- `.gitignore` lists each approved fixture by exact path; any other JSON in the fixture folders (e.g. a family plan) stays ignored, and a test checks it. (RC1-12)

**Tests**
- 12 new checks in `tests/rc2-corrections.test.js`; five RC1 expectations updated with reasons. The 32 pinned plans are unchanged under the new year-below-plan definition.

**Disclosed limits**
- Background checks can take a little longer: plans whose entered budget uses no early Roth money now get one extra check at the recommended amount.
- Release-candidate stamps and cache-busters stay at 20.0 (never deployed).

## 20.0.0-rc1 — 2026-12-11 (release candidate, not deployed)

Corrections from the second independent review of 20.0 (brief "Compass v20.0 RC1"). Built on the reviewed 20.0 commit bd342235; production stays on 19.22 until release approval.

**What counts as success**
- A simulation fails only when some year&rsquo;s expenses go unpaid. A $0 balance alone is not a failure: a pension that pays every bill with no savings behind it now scores 100 (was 0), and $100 of savings no longer flips the result. Savings reaching $0 is reported separately, split into &ldquo;started retirement with $0&rdquo; and &ldquo;used up savings it had&rdquo;. (F1)
- The headline score rounds down, so 89.54% shows 89 and only a perfect run shows 100. Verdicts and the 90% safe-to-spend test use the exact rate. (F3g)

**Figures you can trust**
- Safe to spend shows only the confirmed amount; until the full check finishes it reads &ldquo;Confirming&hellip;&rdquo; with no number. The confirmed limit passes the 90% test and $1,000 more fails it. (F2b)
- A Rule of 55 or Roth &ldquo;what if&rdquo; is flagged when it moves the confirmed safe-to-spend by 5% or more, as well as 3+ score points or a verdict change. (F2a)
- When two warnings matter, the higher-priority one shows and the closed details say &ldquo;1 more warning&rdquo;; the other is listed inside. (F2c)
- Old figures never flash after a plan change: background results are matched to the plan they were computed for. (F3f)
- &ldquo;Retire as planned without changes&rdquo; no longer appears when the result relies on automatic spending cuts; planned reductions are named separately. (F3d)

**Spending analysis**
- With automatic adjustments on, Results compares the same market paths with and without them: how often cuts happen, the median years below plan, the typical cut (median across simulations of each one&rsquo;s median cut, in % and today&rsquo;s dollars), the budget&rsquo;s funded rate without adjustments, and both 90% limits. Cuts are mentioned on the first view when they happen in at least 10% of simulations.

**Screens**
- Results: &ldquo;Chance of covering all expenses&rdquo;, one specific sentence under the verdict, grouped details (Financial security, Spending flexibility, What could change your result), compact Save/Load in the masthead in place of the large saved-plan box.
- Year table: withdrawals, windfall used for bills, payroll tax (its own column, counted once), unpaid, saved back, contributions and market growth; every row reconciles (&ldquo;Adds up&rdquo;); unpaid years shaded; the steady projection is labelled apart from simulated futures. On desktop, Results links to the first unpaid year&rsquo;s row and back.

**Tests**
- The 32 audit plans are tracked (tests/fixtures/audit-v19.22) with a manifest, file hashes and pinned results; any change needs a logged reason. A pinned copy of 19.22 replaces a machine-specific folder. Edge cases (Pension-Zero, Pension-Hundred, Both-alerts) are recreations from case 32. (F3a&ndash;c)

**Disclosed limits**
- Mobile has no year table (unchanged), so the first-unpaid-year link is desktop only; mobile shows the year and amount in the details.
- Background checks take longer because each &ldquo;what if&rdquo; now confirms its own safe-to-spend. The confirmed figures arrive first; the &ldquo;what if&rdquo; alert follows when its check finishes. Measured in Node on the 2-core build machine, case 05: first figures 14s (V20.0: all checks 10s), all checks 24s; the browser on a desktop Mac is several times faster.
- Typical cut sizes come in steps (10%, 19%, 25%) because guardrails cut 10% at a time with a 75% floor.

## 20.0.0 — 2026-12-11

An accuracy release built from an independent audit of 19.22. Many scores change, most of them down, because the old ones were too optimistic. Every change was checked against the auditor's 32 test plans, which are now permanent tests.

**Bills must actually be paid**
- A future now fails if any year's bills can't be paid, not only if savings hit $0. Before, a paycheck contribution or a windfall arriving the same year could keep the balance above $0 while bills went unpaid, and the plan still scored 100. The auditor's example (one spouse retired, tiny savings) went from 100 to 0.
- A windfall that lands in a short year pays those bills first; only the rest is saved.

**Social Security, pensions and taxes**
- Job pay now counts toward Social Security's earnings limit if you claim before full retirement age, and withheld months are credited back at 67, as Social Security does. Pension, annuity and rental income no longer count as earnings: the other-income box asks which kind it is once you enter an amount.
- When both spouses claim early, the lower earner gets their own reduced benefit plus a reduced spousal top-up, added together (the auditor's example: $49,800, was $49,200).
- A pension with yearly raises now starts at the amount you enter and grows from its first payment, not from today.
- Required withdrawals after 75 use last December 31's balance, as the IRS rule does.
- The extra standard deduction at 65 and the $6,000 senior deduction (2025-2028 only, shrinking above $75k single / $150k joint) are now included.
- Social Security and Medicare payroll tax now comes out of wages, up to the yearly wage cap, plus the extra 0.9% Medicare tax on high earners. A new optional switch under salary covers jobs that don't pay into Social Security (common for Texas school districts): Medicare only.

**Retiring before 59 1/2**
- Pre-tax withdrawals before 59 1/2 now include the 10% penalty unless an exception applies. Compass models the Rule of 55: if you retire at 54-59 with pre-tax savings, one question appears asking whether that money is in the plan of the employer you're leaving (all, part, no, or not sure). Compass tracks that money separately and uses it first. "Not sure" is treated cautiously (penalty applies), and Results shows how much the answer matters.
- Before 59 1/2 the order is: taxable savings, penalty-free pre-tax, other pre-tax (with the penalty), then Roth. If the plan relies on Roth money before 59 1/2, Results flags it when that could matter.

**Guardrails**
- Spending cuts can now start when the household's retirement starts (whoever retires first), so the order of the names no longer changes the score (the auditor's couple: 22 vs 31, now 33 and 33). Cuts are decided from the balance at the start of the year.

**Results**
- The score never shows 100 when any future fails, or 0 when any succeeds; tiny shares read "under 1%" / "over 99%".
- When guardrails cut spending, a line right under the score says how often, for how long and how deep.
- One alert at most appears under the score, for uncertainty that really matters (it changes the score by 3+ points or changes the verdict). Everything else is under a collapsed "What's behind this score": bills paid, ran to $0, legacy goal met, both safe-to-spend figures, early-withdrawal penalties.
- A missed inheritance goal is named as such instead of "runs out of money".
- Safe to spend is now confirmed across all your simulated futures against the exact 90% target, a few seconds after the score appears. With guardrails on you see two figures: with guardrails, and with no automatic cuts.
- The "delay retirement" suggestion is scored exactly as it would apply, and says if it also extends the plan.
- A windfall set at or after the plan's last age is now flagged (it was never counted).

**Your saved plan**
- A file missing basic numbers (ages, spending or savings) is refused; one with gaps or adjusted values shows what would change and asks first. Cancelling leaves your plan untouched. (Before, a file with just a salary loaded as a $950,000 sample household.)
- The first time 20.0 opens, it keeps an untouched copy of the plan stored in your browser, as a rollback point.
- The sample plan's health cost after 65 is now $2,435 a person, the 2026 standard Medicare Part B premium alone (it was $0), and the input says so. The sample now scores 50 (was 64); with that same input, 19.22 scored 51.
- On narrow phones the Save plan button no longer runs off the screen.

**Known simplifications** (disclosed)
- The Social Security wage cap is assumed to grow with inflation (it really grows with wages). Work-type other income pays employee payroll tax (self-employment pays roughly double). A worker's excess earnings don't reduce the spousal benefit drawn on their record. The Rule of 55's age-50 version for public-safety workers isn't modeled. The year someone is 59 counts as half before 59 1/2.
- In years when one spouse still works and income tops the retirement budget, leftover wages aren't added to savings (unchanged from 19.x; conservative).
- Simulations run about 20% slower because of the added tax and benefit math (about 1.7 vs 1.4 seconds per 5,000 futures on a laptop).

Test suite grew from 199 to 245 checks. Seven existing tests changed expectations, each with a written reason: the windfall test (it locked in counting the same dollars twice), one guardrail timing test, the guardrail summary (new fields), the windfall-after-end rule, the sample-score gate (64 to 50), one guardrail calibration window, and the pinned sample settings.

## 19.22.0 — 2026-11-10

- Compass now tells you when two linked settings contradict each other. Input Data only checked a box against its partner while you were editing that box, so changing the other one (raising "From your age" past "To your age", say), or opening an older plan, could leave a pair that quietly dropped income or moved a cut. Six cases are now flagged: your part-time income ending before it starts, the same for your partner, Roth conversions ending before they start, a windfall age you've already passed, a spending slow-down before you retire, and "Win back trims below" set at or above "Ceiling (cut above)".
- Each one shows a short note right under the box to fix in Input Data, and the same note on Results ("Check this setting") on desktop and phone. Fix the setting and the note goes away. The windfall note asks whether you've already received it, since that changes the right fix.
- Nothing is changed for you: the score still uses your settings exactly as entered. Checked by comparing full results before and after on the sample plan and six broken-setting plans, which came out identical.
- "Stocks by end" can now be higher than "Stocks now". A glide path that moves into stocks is a real strategy and the calculation already handled it; only the input box blocked it. The glide-path help text and the Charts description now say which way your mix moves.
- Test suite grew from 186 to 199 checks.

## 19.21.0 — 2026-11-10

- Spending guardrails no longer turn a failing plan into a perfect score. Before, a plan that scored 9/100 read 100/100 with guardrails on, because spending could be cut again and again with no limit (to a quarter of plan or less) and "never ran out" still counted as success. Measured on the built-in sample at $160k spending: 9 without guardrails, 100 with them before this release, 49 now.
- New setting under Spending guardrails, on desktop and phone: "Never cut spending below" (50–100%, starts at 75%). Guardrails never trim your other spending below that share of plan. If the money still runs out at that level, that future counts as running out. Plans saved earlier get 75%. Housing and healthcare are never trimmed, as before.
- Guardrails now measure the right thing. They used to compare your spending budget alone to your portfolio, ignoring the Social Security and pensions paying for part of it (and the housing, healthcare and taxes the portfolio also pays). So they cut spending in years the portfolio was drawing well under the ceiling: 98% of the sample plan's cuts happened that way. Now the withdrawal rate is what the portfolio actually has to pay that year, including an estimate of taxes and Medicare surcharges (last year's bill, grown by inflation). In a year when your tax situation changes — the first retired year, a partner retiring, Roth conversions starting or stopping — last year's bill would mislead, so no tax estimate is counted that year.
- Raises in good markets now only win back earlier trims; spending never rises above what you planned. With the corrected measure, uncapped raises could nearly double spending for people whose Social Security or pension covers most of their budget, and then drop it by a quarter or more after a single down year. The "Floor (raise below)" setting is renamed "Win back trims below".
- Results now says how much belt-tightening the score assumes, on desktop and phone: for example "With guardrails on, Compass trims your other spending in 76% of futures. In a typical one, it bottoms out at 75% of plan." Plan at a Glance shows the new limit.
- Plans with guardrails off are unaffected: their results are byte-identical to 19.20 (checked across 15 plan variations at 5,000 futures). The built-in sample still reads 64/100. Plans with guardrails on will score differently, usually lower, because the old score was too optimistic.
- Reviewed independently before release; the review's findings (couples with a partner still working, the year after Roth conversions end, oversized raises) are fixed here and pinned by tests.
- Test suite grew from 167 to 186 checks, including hand-worked examples of each guardrail rule, proof that the old engine fails them, and the household-cash check re-run with guardrails on.

## 19.20.0 — 2026-11-10

- Phone: the "See your results →" button at the end of Input Data now actually takes you to your results. Before, it did nothing — the phone screen and the app each kept their own record of which page you were on, and only one was updated.
- "Update my numbers" now checks each box as you type. Shorthand like "600k" or "1.2m", an age with a decimal ("55.5"), or an age outside 18–100 shows a short message in red and the Next button waits until it's fixed. Before, those boxes said "changed", then quietly kept the old number — and "55.5" was stored as an age, which made the Results paycheck read $0. Clearing a box puts the stored number back; typing the stored number back reads "unchanged".
- When an age update passes your retirement age, Compass has to move the retirement age (it can only plan a retirement that's still ahead). It used to do this silently. Now the update summary lists it under "Adjusted by Compass", and Results shows a "Check your retirement age" note — on desktop and phone — until you set a retirement age yourself in Input Data. The note says plainly that the plan now assumes more working and saving than you may have, so the score may read better than your situation. Modeling someone who has already retired is not supported yet; it's on the backlog as its own piece of work.
- Saved plan files now record when the plan's numbers were last edited, separately from when the file was saved. Before, saving and reopening a two-year-old plan made the Welcome screen say "updated today". Files saved by earlier versions don't carry a trustworthy edit date, so opening one now says Compass doesn't know when it was last updated, rather than guessing.
- "Start over" (and opening any saved file) starts Input Data at chapter 1 with no chapters ticked, instead of reopening on the last chapter of the previous plan.
- If a screen ever fails to draw, you now get a short "Something went wrong on this screen" page that says your plan is still saved, with Reload and "Save plan to a file" buttons — instead of a blank page. The app also now checks that the calculation engine really loaded, not just that a file arrived.
- When the update summary doesn't know your earlier score, it says "Here's where you stand." instead of wrongly claiming "Right where you left it."
- No changes to any calculation. The built-in sample still reads 64/100. Test suite grew from 136 to 167 checks, including one that fails loudly if a built-in default ever changes (that would quietly relabel every untouched sample plan as a personal one).

## 19.19.0 — 2026-08-10

- The Welcome screen now shows you your plan instead of just three buttons. Your score sits at the top, with your retirement age, spending and horizon beneath it, and a short list of the figures that go stale on their own while a plan sits unopened — your ages, your balances, your salaries, your Social Security estimates, and your pension if you have one — each showing the value you last entered.
- Compass now remembers when you last edited a plan, so the screen can say "It's been 14 months" rather than a generic greeting. Plans already saved in your browser have no such record and can't be given one retroactively, so the first time you open one it says plainly that it doesn't know, rather than guessing.
- New "Update my numbers" flow: four or five short steps covering only the figures somebody else authors and restates every year. Each step tells you where to look — your statement, a pay stub, ssa.gov, your plan administrator. Steps that don't apply don't appear: a single person is never asked about a spouse, someone already retired skips salaries, someone already claiming skips Social Security.
- Fields in that flow arrive already filled in with what you last entered, shown in grey. Type over one and it turns dark and reads "changed". Nothing is ever blank, so there is no way for a field you left alone to be misread as zero.
- Everything the flow doesn't cover is handled by one question at the end — "has anything changed in your life?" — which opens Input Data if you say yes. Assumptions like inflation, expected returns and your glide path are deliberately left out of the refresh; they live in Input Data where changing them is a deliberate act.
- Finishing the flow shows what your update did: your old score, your new one, and a line for each figure you changed.
- The pension help text now says which number to take off your statement. Without a cost-of-living increase, Compass treats what you enter as a fixed amount for the whole plan, so it wants the estimated benefit at retirement — not the amount earned so far, which models someone who stops accruing today. This ambiguity was already in the app; it is now spelled out.
- Under the hood: the Welcome screen's score is computed in small slices so the page stays usable while it runs. A full recompute takes about seven seconds and would have frozen the buttons. The sliced version produces exactly the same number — asserted against the full calculation at the real 5,000-path count.
- Test suite grew from 103 to 136 checks, including proof that a field you leave alone is written back exactly as it was, and that the sliced score matches the full one. The built-in sample still reads 64/100.

## 19.18.0 — 2026-07-17

- Salaries no longer silently grow at the inflation rate. Each person now has their own "Expected annual pay increase" field (0–10%, new plans start at 2.5%) in the Salary & contributions chapter, on both desktop and phone. Your salary compounds at your rate until you retire; your partner's compounds at theirs until they retire — and changing the inflation assumption no longer changes anyone's raises.
- The grown salary flows through everything it should: yearly contributions, take-home wages, taxes, and the wage figure used by the age-50+ catch-up contribution rules. IRS-style limits (contribution caps, the Roth catch-up wage threshold) still grow with inflation, as they do in real life.
- Existing plans are untouched: a plan saved before this release automatically gets its pay-increase fields set to its own saved inflation rate, which reproduces the old math exactly — same score, same numbers. (Only edge: a saved inflation above 10% would be capped at 10% for this field; no realistic plan has that.)
- "Your Plan at a Glance" on Results gained a "Pay increase" row alongside the other assumptions, showing both rates for a couple.
- Help text spells out the fine print: 0% means your paycheck stays the same dollar amount, and raises don't change the Social Security benefit you entered (that's its own input).
- Test suite grew from 97 to 103 checks, including permanent ones proving salary growth is independent of inflation. The built-in sample still reads 64/100.

## 19.17.0 — 2026-07-16

- Added a "Private by design" note to the Welcome screen: everything you enter stays on your device — there's no server, no account, and no tracking, so nothing you type can be seen by anyone else, including whoever shared the app with you. A shorter version of the same note appears at the top of chapter 1 of Input Data, right where you start typing real numbers. This was verified against the actual code and hosting before being written: the app makes no network calls of any kind with your data.
- Fixed a stale version stamp inside saved plan files (they were labeled 19.10 regardless of the app version that saved them; purely informational — loading was never affected).
- No changes to any calculation, score, or on-screen figure. The built-in sample still reads 64/100.

## 19.16.0 — 2026-07-16

- The "Your Plan at a Glance" panel on Results now also shows the four assumptions behind the numbers: the inflation rate, the average stock return, the average bond return, and the spending guardrail adjustment. They sit grouped together at the bottom of the panel, on both the desktop and phone views.
- The guardrail row reads "Off" when spending guardrails are turned off (rather than showing a percentage that isn't actually doing anything), and shows the adjustment percentage when they're on.
- No changes to any calculation, score, or on-screen figure. The built-in sample still reads 64/100.

## 19.15.0 — 2026-07-16

- Input Data is now an 8-chapter guided wizard instead of one long 40+ field page. A chapter list runs down the left side (The people · What you've saved · Salary & contributions · Spending · Guaranteed income · Your home · Investments · Fine-tuning), each chapter opens with a plain-English "Why we ask" explainer, and Back / Next buttons walk you through in order — though you can jump to any chapter from the list at any time. Chapters you've been through get a checkmark, and a thin progress bar tracks where you are.
- Your score is no longer shown anywhere while you're entering data — no live chip in the header, no number at the bottom of the page. Watching the score jump around mid-entry caused more anxiety than insight. The number now appears only after you press "See your results" at the end of chapter 8.
- The navigation at the top of every screen is reorganized into two labeled steps: "Step 1 · Enter" (Input Data) and "Step 2 · Your plan" (Results, Try Changes, Charts), so the intended order of use is visible at a glance.
- A small "Save plan" link now lives in the wizard's footer on every chapter, so you can save your progress to a file mid-entry without finishing first. (Your numbers also continue to auto-save in the browser as you type, exactly as before.)
- On the phone, the chapter list becomes a "Contents" sheet that slides up from the bottom, the same Step 1 / Step 2 switcher sits in the header, and the +/- buttons and switches are bigger for easier tapping.
- The one-line helper under each field label was rewritten to shorter, more concrete phrasing (the deeper "i" explanations are unchanged), and the home question is now labeled plainly "Own or rent."
- The former "Advanced assumptions" collapsed section is now a normal final chapter, "Fine-tuning."
- If you refresh the page mid-entry, the wizard reopens on the chapter you were on.
- A pleasant side effect: because no score is shown during entry, the app no longer re-runs the full simulation after every keystroke on this screen, so typing feels snappier.
- No changes to any calculation, score, or on-screen figure. The built-in sample still reads 64/100.

## 19.14.0 — 2026-07-10

- Fixed a spot on Results that overclaimed what Try Changes offers ("Every dial lives on Try Changes") — it now says how many levers actually live there (four for a couple, three if it's just you).
- The glide-path chart on Charts used to describe your mix as "easing out of stocks" even when that setting is turned off and the line is flat. The description now matches whichever way the toggle is actually set.
- The two balance and income charts were showing y-axis numbers like "$5110k" instead of "$5.11M" — switched to the same clean dollar formatting used everywhere else in the app.
- The year-by-year numbers table was clipping its own last column (ending balance) even on a reasonably wide screen. Gave the table more room to breathe without changing anything else on the page.
- Added a one-line hint on Input Data telling you that you can tap any number to type it exactly, instead of only dragging the +/- buttons.
- Dropdown menus (like "where your contributions go") used to show the value on one side and a tiny arrow pinned far away on the other. The arrow now sits right next to the value, so it reads as one control.
- Removed a duplicate "save or load your plan" box that was showing up twice on the same screen.
- Fixed two field labels that were wrapping awkwardly onto two lines ("Your employer contributions go to" and "Assume higher future tax rates") by giving them more horizontal room.
- No changes to any calculation, score, or on-screen figure. The built-in sample still reads 64/100.

## 19.13.0 — 2026-07-10

- Fixed a trust problem on plans that are already doing great: at 100 (or close to it), the "Three Moves, Ranked" section used to show three cards all reading "+0 points" — changes that don't actually buy you anything. A move now only shows up if it's worth at least a full point. When your plan is already at the top of the range and nothing we test can improve it, you'll see a plain note saying so instead of empty cards. This applies everywhere moves are shown — Results, Try Changes, and the phone view.
- The "Try Changes" comparison chart had the same problem in reverse: near a perfect score, it could show several bars that all looked identical. Same fix — only real improvements are shown, and a short note now explains that the individual moves overlap, which is why they don't add up past 100.
- The four sliders on Try Changes (retire age, spending, and Social Security claim ages) now show the low and high end of their range underneath the track, plus small tick marks, so you have a sense of where you're dragging to. You can also click or tap the number next to any slider and type an exact value, the same way you can elsewhere in the app.
- No changes to any calculation or scoring logic — this release only changes what's displayed and when. The built-in sample still reads 64/100.

## 19.12.0 — 2026-07-10

- Reorganized the Input Data questionnaire. Related fields used to all pour into one flat grid per section, so a large section like "Guaranteed income" could hold 18 fields across five topics with nothing visually tying them together, and toggling one setting on or off could reflow everything below it. Fields are now grouped under small labeled headers (for example, Social Security · Your pension · Partner's pension · Your part-time income · Partner's part-time income), so related fields stay together and turning something on or off only moves its own small group.
- Fixed the two part-time-income "Amount / yr" fields reading identically when both you and your partner have one. They're now "Your amount / yr" and "Partner's amount / yr" — clear at a glance and to a screen reader.
- Removed an unused, unreachable variant of the questionnaire that was never actually shown to anyone (a leftover from early design exploration). No visible change; the questionnaire you see is unchanged in content, only its section grouping and labels above.
- No changes to any calculation, score, or on-screen figure. The built-in sample still reads 64/100.

## 19.11.0 — 2026-07-10

- The app no longer depends on any outside server to load. It used to fetch React and its code-translator (Babel) from a third-party public host every time someone opened it; if that host ever had an outage, the app wouldn't start. Those files now live inside this project and are served with it. Verified byte-for-byte against the official published files before being added.
- Faster load: switched from the "development" build of React (larger, with extra console warnings for people writing code) to the "production" build (smaller, no change in behavior).
- If a required file still fails to load for some other reason (e.g. a bad connection), the app now shows a plain message — "Something did not load, please check your connection and refresh" — instead of leaving the screen stuck on "Running your plan..." forever.
- Removed a second, duplicate copy of the app's front page (`cover.html`) that dated back to an early redesign and had no remaining purpose; the app has one entry page now. This also removes a long-standing risk of the two copies drifting out of sync.
- Fixed one remaining slider (the "Try Changes" age/spending dials) that a screen reader announced with no name or readable value.
- No changes to any calculation, score, or on-screen figure. The built-in sample still reads 64/100.

## 19.10.0 — 2026-07-07

- Part-time income is now one channel per partner. Instead of V19.9's single income with a "who earns it" choice, couples get two independent part-time / other-income sections — yours and your partner's — each with its own on/off switch, annual amount, and start/stop ages. A household where both of you work part-time (different amounts, different years) can finally be modeled as it really is.
- Each income is timed against its earner's own age, and the Social Security earnings test reduces only the earner's own early-claimed benefit — never the partner's. The two reductions are fully independent.
- Plans saved under V19.9 with "who earns it" set to your partner are migrated automatically on load: the same income stream simply moves to the partner's new section. Plans where you were the earner, and all single-person plans, are unchanged.
- Added automated checks: both jobs pay into the household simultaneously, the two earnings-test reductions are independent and additive, each channel gates on its own earner's age, and old saved plans migrate correctly. The built-in sample still reads 64/100.

## 19.9.0 — 2026-07-06

- Fixed the tax calculation so every fully-retired year is funded exactly. Previously, in tax-heavy years (for example a large Roth conversion), the calculation could stop before it finished and leave thousands of dollars of spending or taxes unfunded while still marking the plan on track. Money in the accounts always balanced, but the household's cash didn't; now income plus withdrawals equals spending plus taxes plus any saved surplus, to the dollar.
- Rebuilt "Safe to spend." It used to show "$20,000" even for a plan that scored 0/100 at that spending, and it could understate strong plans. Now it shows **None** when no spending level reaches about 90% success, expands above its old cap for well-funded plans, and is clearly labeled an estimate.
- Made what you see match what the app uses. If an edit makes two values contradict (for example, raising your current age to your retirement age), the dependent value is corrected immediately and everywhere — on screen, in the saved file, and in the calculation — with a short note telling you what changed. Before, the screen could show one thing while the engine quietly used another.
- Fixed plans that go broke and later recover so they no longer claim "the money lasts the full plan." They now say both facts: it ran out around age X, then recovered later. The year-by-year table and the danger-age line use the same honest wording.
- Added a "who earns it" choice to part-time income for couples. The Social Security earnings test now reduces only that person's benefit, instead of always reducing yours even when your partner is the one working.
- Fixed the retirement paycheck in surplus years (when guaranteed income covers everything): it no longer breaks the bar with a negative slice, and instead shows the leftover as saved back into your portfolio. If one partner is still working at the plan's end, the paycheck now says a fully-retired snapshot isn't available yet instead of mislabeling a still-working year.
- Corrected the 2026 Medicare IRMAA top-tier surcharge to the official $529.60 (a July 2026 change had set it to $529.70 in error).
- Disclosed, in the app and the README, that the special Social Security earnings limit for the single year you reach full retirement age is not modeled.
- Accessibility and layout: the main navigation is now keyboard-operable and stays in view down the whole Results page, small labels are darker for readability, the big score scales down on smaller screens, and switching between phone and desktop keeps you on the same screen.
- Added automated checks for each of the accuracy fixes above (household-cash funding, the spending estimate, the see-what-the-engine-uses guarantee, the surplus paycheck, and per-earner Social Security). The built-in sample still reads 64/100.

## 19.8.0 — 2026-07-05

- Split the "Tight" verdict band into two: scores 80–89 still read "Tight," but 65–79 now reads "Shaky" — a plainer signal that a meaningful share of futures run out of money, since that band used to share a word with scores as high as 89. "On Track" (90+) and "At Risk" (under 65) are unchanged. This only changes labels and color, not how any plan is scored.
- Made the small-caps labels and navigation tabs throughout the app bigger and darker — the main tabs, section headers, questionnaire field labels, and captions were too small and too light (measured contrast below accessibility guidelines). Fraction suffixes like "/100" next to the big score, and decorative icons, were deliberately left as-is.

## 19.7.0 — 2026-07-05

- Added a "Your Plan at a Glance" panel beside the score on Results, so the number now comes with the life it describes: retirement age(s), Social Security claim age(s), everyday spending (clearly labeled as excluding housing and healthcare) next to the safe-to-spend figure, legacy goal (or "None set"), plan horizon, and the monthly retirement paycheck.
- Replaced the old "Why the Verdict Reads That Way" section — which mostly repeated numbers now shown elsewhere — with "How It Could Play Out": the range of results a good simulation is actually for. It shows the end balance in rough markets (bottom 10%), the middle outcome, and strong markets (top 10%), plus how long the money lasts in the middle case and the share of futures that ran the balance to $0 at some point.
- Both additions appear on the phone view too, so mobile Results now carries the same plan-at-a-glance facts and the outcomes range.
- No change to how anything is simulated or scored — these are existing numbers, surfaced. The built-in sample still reads 64/100.
- Added automated checks that the new rough/middle/strong figures are correctly ordered and match the year-by-year table exactly.

## 19.6.0 — 2026-07-05

- Made the headline score honest to its own label. "Chance of never running out" now counts a future as a failure if the balance ever hits $0 — even if a later windfall or delayed Social Security brings it back on paper. Previously a plan that went broke for years mid-retirement and recovered was still counted as a success, which could badly overstate safety (one real plan read 100% when nearly half its futures spent years at $0).
- Added a short plain-English line under the score, when a meaningful share of futures deplete, pointing at *when* the money first runs low (e.g. "In the harder futures, the money first runs low around age 63").
- Added a tooltip on the score explaining the rule: a future counts as a failure if your balance ever hits $0, even if it later recovers.
- This changes only how success is *counted*, not how any future is *simulated*. No plan's dollars change; a plan's score can only stay the same or drop (more honest). Plans that never go broke — including the built-in sample — are unchanged.
- Added automated checks proving a broke-then-recovered future scores as a failure and that the "ever went broke" flag never silently clears.

## 19.5.0 — 2026-07-04

- Fixed a bug where a planned Roth conversion could be taxed as income even when the account didn't have enough money left to actually convert it.
- Fixed a bug where working part-time after claiming Social Security early could understate your benefit more and more each year as inflation compounded.
- Fixed a bug where the Medicare surcharge (IRMAA) could be silently skipped in years fully funded by Roth withdrawals, even when it was owed.
- Fixed a bug that overtaxed capital gains for retirees with little or no other income, by not letting unused standard deduction shelter those gains.
- Leftover guaranteed income (like a large required withdrawal in a low-spending year) is now saved into your account instead of disappearing from the math.
- A windfall or inheritance arriving after a plan had run out of money now stays in the plan and can make it solvent again, instead of showing up for one year and then vanishing.
- Corrected the required-withdrawal table for ages 111 and up, which had been frozen at the age-110 rate.
- Corrected a one-dollar-a-month rounding difference in the top Medicare surcharge tier.
- Added dozens of new automated checks (including a 1,152-scenario check that money is never gained or lost unaccounted for) to help keep the math this accurate going forward.

## 19.4.0 — 2026-07-03

- The phone view now tells you Try Changes and Charts exist on the desktop site, since the phone view only ever showed Results and Input Data.

## 19.3.0 — 2026-07-03

- Simplified the app from five tabs to four, renamed to say what each screen does: Input Data, Results, Try Changes, and Charts.
- Retired the Income & Odds tab: its stocks-vs-bonds glide-path chart now lives on Charts (after the paycheck chart), and its move-comparison bars now live on Try Changes — so the place you compare moves is the place you try them.
- Move point values are now computed one way, at the full simulation path count, and shared everywhere they appear. The Results cards, the Try Changes bars, and the mobile cards always show identical numbers (previously the cards used a faster estimate that could differ by a couple of points).
- Added automated checks proving the move numbers are exact, deterministic, and always agree with the headline score.
- Updated all on-screen wording that referred to the old screen names.

## 19.2.0 — 2026-07-03

- Added a year-by-year table to the Projection page (collapsed behind a "See the year-by-year numbers" button) showing age, starting balance, wages, Social Security, pension and other income, portfolio withdrawals, expenses, taxes, and ending balance for every year of the plan.
- The table offers three views: Average markets (returns at their long-run average every year), Rough markets (an actual unlucky simulated future — only 1 in 10 turn out worse), and Strong markets (an actual lucky one — only 1 in 10 turn out better).
- Amounts can be shown in future dollars (default, matching the charts) or today's dollars; each year's ending balance always equals the next year's starting balance in both modes.
- When a view runs out of money, the table says so plainly ("the money runs out at age 84") and tints the affected years.
- Added permanent automated checks proving every year's numbers reconcile exactly with the simulation — the table doubles as an ongoing engine spot-check.

## 19.1.0 — 2026-07-03

- Removed leftover internal labels from every screen's footer.
- The "load your saved plan" prompt no longer appears right after choosing to start a new plan.
- Clarified the paycheck age shown for couples: it's whichever partner finishes working later, explained when that differs from your own retirement age.
- Made the top navigation stay in view while scrolling on desktop.
- The Cover page no longer lets you change your plan directly. Its "moves" now open the Rework page with that change already queued up, so nothing is applied until you choose to publish it.
- Extended the "these are sample numbers" notice to every screen that can show sample data, not just the Cover.
- Added a live running score to the questionnaire so you can see it change as you answer, without scrolling to the bottom.

## 19.0.0 — 2026-06-29

- Rebuilt the age timeline as exact elapsed years: today’s balance is shown unchanged at today’s age, and each later balance belongs to the following birthday.
- Removed the extra return and extra ending-age spending period from every projection.
- Kept retirement, Social Security, Medicare, RMD, pension, housing, and other cash flows attached to the age when they occur.
- Added explicit prior-year W-2 wage fields for the 2026 Roth catch-up test instead of silently substituting current salary.
- Added pre-tax/Roth destination fields for employer contributions and applied the correct current-year tax treatment.
- Added executable coverage checks proving every saved-plan setting has an editable desktop and mobile field and every rendered field has both help text and a tooltip.
- Made selects, toggles, and tooltips keyboard/screen-reader accessible, and fixed tap-to-open tooltip behavior.
- Strengthened the coverage check so missing or incorrectly connected field explanations fail automatically.
- Added timeline boundary checks for contribution years, retirement, Social Security, Medicare, RMDs, mortgage payoff, and depletion age.
- Added a public project guide and reconciled technical, backlog, audit, and release-workflow documentation after deployment.

## 18.14.0 — 2026-06-28

- Split each person's employee contribution rate from the employer contribution rate.
- Employer contributions now grow the pre-tax portfolio without reducing take-home pay or receiving an employee tax deduction.
- Added the separate 2026 employee, catch-up, employer-plus-employee, and compensation limits.
- Applied the 2026 Roth catch-up rule for higher earners using current annual salary as the available wage proxy.
- Updated 2026 federal brackets, standard deductions, capital-gains brackets, Social Security earnings limit, and Medicare Part B plus Part D IRMAA surcharges.
- Added exact financial invariants for contribution flows, limits, taxes, Social Security, Medicare, and saved-plan compatibility.

## 18.13.0 — 2026-06-28

- Restored V17's intended input contract: everyday spending excludes housing and healthcare.
- Restored the combined annual property-tax and homeowners-insurance input, which continues after mortgage payoff.
- Clarified that the monthly mortgage amount is fixed principal and interest only.
- Prevented retirement spending from silently drawing down portfolios while everyone is still working.
- Prevented retirement healthcare costs from being charged before the covered person retires.
- Stopped inflating fixed mortgage principal-and-interest payments.
- Added executable financial regression tests for contributions, accumulation years, and housing costs.

## 18.12.0 — 2026-06-28

- Made every numerical questionnaire value directly editable and exactly displayed on desktop and mobile.
- Kept the plus and minus buttons for quick adjustments without forcing typed values into their increments.
- Added formatted-entry support, range and precision validation, mobile number keyboards, and accessible labels.
- Added automated checks for exact values, validation, decimal precision, and button limits.
