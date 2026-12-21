# The short road against a plain chat (locked 21.12, not run)

**The decision it serves.** What five people get in the field test: the Compass link, or a ready question to paste into a chat. If nothing separates them, no more is built before the five sessions.

**Why again.** Two blind readings on 17.12 preferred the chat (34.5 of 60 against 24.5, then 35.5 against 22.5). The Compass was then about 1,242 words long. The short road is new, and so are the model and the prompt.

**What is compared.** 11 invented texts from `holdout-2-2026-12-17.json`: every one of its texts that has a recorded direction. For four more the Compass asks for more, so there is nothing to compare; that favours the Compass.

- Compass: the words of the three screens, from recorded answers and the page's own functions.
- Chat: the same model, one message, the way a person would ask: what is stuck, the text, and "what can I offer from this, and whom should I approach first?"

**The reader.** Another model, blind, in both orders. One question: after which answer are you more likely to send one message, today, to one real person. A win counts only when both orders agree.

**The rule, written before the first call.** One-sided sign test over the texts with a winner.

| Result | What is done |
|---|---|
| Chat better, p at most 0.05 | The five get the ready question, not the link. Development of the Compass stops until a person says otherwise. |
| Compass better, p at most 0.05 | The five get the link. |
| Neither | The five get the link, because it is ready, and nothing more is built before they are done. |

**Prediction.** Chat better 0.45, Compass better 0.15, neither 0.40. So P(change) is 0.45. It is scored with Brier after the run.

**Limits.** A model reading for a person is a lower bound, and it shares a family with both sides. It does not measure a message sent. The texts were used once, to choose between two prompts, though not to write either. Best possible p with 11 texts is 0.0005.

**Cost.** 33 calls. Estimate 0.7 USD, from the prices of the two earlier rounds; the script stops at 1.2 USD.

**Fingerprints.** `compare-chat.mjs` sha256 `38cd94d012462cbae9addc28eae9dab360e933d3849224eecc7b8915e6feb96f`. Inputs, prompts and models: `08ef3b69f397dc9fd00e330a6f567d5b0abc0c5aa832c25dcecf1e1fef3a4a08`, checked by the script on every run.
