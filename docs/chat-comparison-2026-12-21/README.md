# The short road against a plain chat (locked and run 21.12)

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

---

# Result (21.12)

**The chat was better in 11 of 11 texts, in both orders.** One-sided p=0.0005, the smallest possible with 11 texts. 33 calls, no errors, 0.80 USD (the estimate was 0.7). The script and the inputs are the locked ones.

**By the rule:** the five get the ready question, not the link, and development of the Compass stops.

**Prediction score.** I gave "chat better" 0.45. Brier 0.30 on that outcome.

**What the reader said, again and again.** The chat names whom to write to first, and gives one message in the person's own voice with their own facts. The Compass gives three drafts to choose from, stiff, that quote a problem nobody told the person about.

**A flaw in the measurement, against the Compass.** On the page a draft shows only after the person picks how they know someone, so "you told me about it" shows only to those who were told. The reader saw all three drafts at once, and that is part of the complaint. The other reasons stay: no named first person, not the person's voice, not their facts. It is also the third blind reading that prefers the chat. The rule is not changed after the fact.

**What the chat does worse.** It gives prices and quantities the person did not write. The Compass gave none. The count in `score` includes list numbers, so it is not a count of invented facts.

**Not shown.** That people send more messages after a chat. Only the five sessions can show that.

# Correction by the owner (21.12, after the run)

The comparison assumes the person knows what to ask. That may be the difficulty itself.

- The chat's question was written by the author of the test. It already joined what is stuck, one case, what to offer and whom to approach first.
- Both sides got a finished case. Getting to that case was not tested, and it is what the first two screens of the Compass are for.

**What the result does support.** Given a good question and a case, the chat's answer is better than the Compass's three screens.

**What it does not support.** That a person alone with a chat gets there, or that the Compass is not needed. "Development stops" was wider than the evidence. The rule was locked, but it was the wrong rule for that question.

**What is open.** Where the difficulty is: in asking, in finding the case, or in sending. The five sessions now check it (`five-people-kit.md`).
