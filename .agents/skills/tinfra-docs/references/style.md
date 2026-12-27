# Writing style

This is the part of the standard that matters most. Readers forgive a missing page sooner than a page that wastes their time with text that sounds generated.

## 1. What makes docs read as machine-written

A model writes the most probable sentence. The most probable sentence about a product is the one that fits every product: "a powerful, flexible way to streamline your workflow". It contains no fact the reader can check, so the reader stops reading closely and starts skimming for code. Wikipedia's editors describe the same effect: generated text replaces specific facts with "generic, positive descriptions".

The surface signs come from that one habit:

- **Stock vocabulary.** Words that became far more frequent after 2022 (delve, crucial, robust, showcase, underscore, landscape). A study of 15 million PubMed abstracts found these "style words" jumped abruptly once LLMs arrived.
- **Stock moves.** A fact followed by ", ensuring…", "not just X but Y", lists of exactly three adjectives, a closing "In summary" paragraph.
- **Stock structure.** Every point a bold-lead bullet, a heading every two paragraphs, sentences all the same length, warm openers and congratulations.

Removing the words is not the fix. If you delete "robust" and the sentence still says nothing specific, it is still a bad sentence. The fix is always the concrete thing: the command, the number, the default, what appears on screen.

## 2. Principles

1. **Say the concrete thing.** Each sentence states a behavior, a value, a command or a result the reader can check. If a sentence could appear in another product's docs unchanged, rewrite it with a Tinfra fact or delete it.
2. **Commit.** Write what the system does, in the present tense. If you are not sure, find out or mark `[VERIFY: …]`. Never hedge ("may", "in some cases", "typically") to cover a gap in your knowledge. Use "may" only for real variability, and then say what it depends on.
3. **Talk to one person.** Second person, active voice: "Run `tinfra test`." Not "we", not "the user", not "one".
4. **Use plain verbs.** "Is", "has", "runs", "starts", "uses". Not "serves as", "boasts", "leverages", "utilizes".
5. **Don't sell.** The reader already chose Tinfra. No adjectives that praise the product: powerful, seamless, effortless, blazing, cutting-edge, intuitive.
6. **Don't narrate the document.** No "In this guide we'll…", "Let's take a look", "As mentioned above", "Now that you have…". Start with the action.
7. **Stop when you are done.** No summary of what the reader just did, no congratulations. End with the verify step, cleanup, or the next link.
8. **Explain why with a fact, once.** "Commands are argument arrays, not shell commands, so `&&` and `$VAR` are passed as text." That is better than "for safety and reliability".
9. **Name limits where the reader hits them.** "Without isolation, migrations do not run when the database starts." Saying what a tool doesn't do is part of describing it.
10. **Vary the rhythm.** Mix short sentences with longer ones. Don't start three paragraphs the same way. A two-word sentence is fine when the content is two words.

## 3. Flagged words

Flag density, not a single hit. One "key" in a sentence about a primary key is correct. Five words from this list in one section means the section was not written from facts.

| Flagged | Write instead |
|---|---|
| leverage, utilize, make use of | use |
| robust, comprehensive, powerful, flexible | what it handles: "retries until…", "accepts a string or an array" |
| seamless(ly), effortless(ly), easily, simply, just | delete, or show the step |
| streamline, enhance, empower, unlock, elevate, supercharge | simplify, improve, let you; or name the action |
| crucial, essential, vital, pivotal, key (as adjective) | delete, or say what breaks without it |
| delve, deep dive, dive into, explore | read, cover, "how X works" |
| landscape, ecosystem, realm, world of, journey | the specific noun |
| highlight, underscore, showcase, emphasize (as verbs) | show, state, or delete |
| serves as, functions as, acts as, boasts, offers | is, has, runs |
| Additionally, Moreover, Furthermore, Notably, Importantly | "Also", or just start the sentence |
| a testament to, plays a role in, is designed to | say what it does |
| it's important to note, it's worth noting, keep in mind, note that | delete the opener and keep the fact |
| in order to | to |
| please, please note | delete |
| currently, latest, soon, at the moment, going forward | delete, or give the version |
| we, our, us | you, or the name of the thing that acts (Tinfra, the runner) |
| click here, here, this link, learn more | the destination's name |
| in summary, in conclusion, overall, to sum up | delete the paragraph |
| Let's…, Whether you're X or Y, In today's… | delete |

The script `scripts/check-style.sh` finds most of these. It cannot judge them.

## 4. Flagged patterns

| Pattern | Looks like | Fix |
|---|---|---|
| Participle tail | "…with its own database, ensuring isolation." | Cut the tail. If the consequence matters, make it a sentence with a fact. |
| Copula avoidance | "The project serves as…", "The client offers…" | "The project is…", "The client has…" |
| Negative parallelism | "not just X but Y", "isn't X, it's Y" | State Y. Keep at most one per page, and only if the reader really expects X. |
| Rule of three | "fast, secure and lightweight" | Keep the one you can back with a fact. Three items are fine when there really are three. |
| Vague link | "associated with", "related to", "in connection with" | Name the relation: "boots from", "listens on", "writes to". |
| Vague authority | "best practice suggests", "it is recommended" | Give the instruction and the reason. |
| Hedge for missing facts | "details may vary", "in most cases" | Find the fact or mark `[VERIFY]`. |
| Narration | "In this section we'll…", "Now that you've…" | Start with the action. |
| Summary | "In summary, you…" | Delete. |
| Enthusiasm | "Congratulations!", "That's it!", "Awesome", emoji | Delete. Say what is now true. |
| Bold-lead bullets | "**Isolation:** … **Speed:** …" | A paragraph, or a table if the items are the same kind. |
| Heading inflation | A heading every one or two paragraphs | Merge sections until each heading covers a step or a real topic. |
| Dash drama | "The service — listening on port 0 — prints…" | Two sentences, or a comma. Don't use em dashes in docs prose. |
| Vague result | "You should see it working." | The exact output, or what changes on screen. |

## 5. Rewrites

Each "after" uses a fact from the Tinfra docs or code. Copy the method, not the sentences.

1. **Copula.** Before: "The project serves as the bridge between your tests and your infrastructure." After: "The project names each resource. A test lists the names it wants in `needs`."
2. **Participle tail.** Before: "Borrowed resources are left untouched, ensuring your data stays safe." After: "Tinfra does not start, reset or stop an `external` resource."
3. **Negative parallelism.** Before: "A contract isn't just a type, it's a runtime guarantee." After: "`client.call` validates the response against the contract."
4. **Didactic opener.** Before: "It's important to note that loading the configuration executes code." After: "Loading `tinfra.config.ts` executes it. Only run projects you trust."
5. **Narration.** Before: "In this guide, we'll walk through how to test a users service." After: "Run two tests against a users service, then break one of them."
6. **Hype.** Before: "Tinfra seamlessly leverages robust isolation to unlock reliable database testing." After: "With `isolate: 'test'`, each test gets its own copy of the migrated database."
7. **Vague authority.** Before: "Best practice suggests using argument arrays." After: "Write `command` as an array. It is not run through a shell."
8. **Hedge.** Before: "In some cases, readiness may take a while and fail." After: "A `service` has 30 seconds to become ready. Raise `ready.timeoutMs` if it needs more."
9. **Rule of three.** Before: "Tinfra is fast, flexible and reliable." After: one claim with its evidence, or nothing. "Tinfra releases resources in reverse dependency order, also after an error" is checkable; "reliable" is not.
10. **Summary.** Before: "In summary, you ran the example, read the test and made it fail." After: delete it and end with the next page link.
11. **Audience opener.** Before: "Whether you're testing an API or a database, Tinfra has you covered." After: "Start with a raw request. Add a contract when you want the response validated."
12. **Bold-lead bullets.** Before: "**Lifecycle:** Tinfra manages it. **Flexibility:** Use any runner." After: "Tinfra starts and stops the service. The assertions stay in Vitest, `node:test` or `bun:test`."
13. **Connector.** Before: "Additionally, you can select bindings." After: "`--only=api,db` selects bindings."
14. **Vague result.** Before: "You should see the tests pass." After: "Vitest prints `Tests  2 passed (2)`."
15. **Enthusiasm.** Before: "Congratulations! 🎉 You've written your first integration test!" After: "Restore `'nobody'` and both tests pass."
16. **Dash.** Before: "The service — which listens on port 0 — prints its URL." After: "The service listens on port 0 and prints `TINFRA_READY` with its URL."
17. **Filler adverb.** Before: "Simply run `tinfra generate` and you're good to go." After: "Run `tinfra generate`."
18. **Time words.** Before: "Tinfra currently lacks an object-storage resource." After: "Tinfra has no object-storage resource."

## 6. Manual passes

Run these after the script, in order. Each takes a minute on a normal page.

1. **Specificity.** For each paragraph ask: could this appear in another product's docs? If yes, replace it with a Tinfra fact or delete it.
2. **Deletion.** For each sentence ask: what fact does the reader lose if I delete it? If none, delete it. Expect to cut a fifth of a first draft.
3. **First sentences.** Read only the first sentence of every paragraph. Together they should tell the page's story. If one is a throat-clearing line ("There are several ways to…"), cut it and promote the next sentence.
4. **Rhythm.** Read the page aloud, or at least in your head at speaking speed. Where three sentences in a row have the same length and shape, change one. Where you run out of breath, split.
5. **Format.** Headings are sentence case. Bold only on UI labels. Lists hold items of the same kind; a list of one or two items is a sentence. No emoji, no em dashes, straight quotes in code.
6. **Claims.** Every number, default, flag, path and output traces to code or to a run you made. Unverified claims become `[VERIFY: …]` and block publishing.
7. **Depth check.** If a pass only swapped words, go back to pass 1. Surface fixes on a vague page produce a vague page that is harder to spot.

## 7. What good sounds like

Short extracts from docs that developers trust. Notice the specific claims, the opinions with reasons, and the absence of praise.

- SQLite: "SQLite is not directly comparable to client/server SQL database engines … since SQLite is trying to solve a different problem." It states what the tool is not, and why. (sqlite.org/whentouse.html)
- Go: "A straightforward translation of a C++ or Java program into Go is unlikely to produce a satisfactory result." A definite opinion the reader can act on. (go.dev/doc/effective_go)
- Kubernetes: "This command starts a proxy." Present tense, subject first, no adjectives. (kubernetes.io style guide)

Style rules are tools for this result, not a detector to evade. Older human writing also uses triads and the occasional dash. A page passes when a reader gets facts from every sentence, not when it scores clean.
