# Shipping with AI

Companion code for [Shipping with AI](https://shippingwithai.quora.com/), notes from building and shipping AI features in real products, by [Sayam Jain](https://www.sayamjain.com).

Each folder is a small, runnable experiment behind one article. Data is synthetic; nothing here contains real conversations or keys.

New tests arrive by email on [Substack](https://sayamjn.substack.com), one issue per test. MIT licence ([`LICENSE`](LICENSE)); each folder's dependencies keep their own licences.

## Results

Every number comes from the runs committed in each folder. Most are scored in code against hand labels; where a demo was graded by hand, its post says so. Each post has the full method and what the test does not prove. A demo gets its row when its post ships.

| Folder | Post | Result |
| :--- | :--- | :--- |
| [`01-agent-or-workflow`](01-agent-or-workflow) | [Not every AI feature needs an agent](https://www.sayamjain.com/blog/not-every-ai-feature-needs-an-agent) | The workflow made 1 model call and found both promises every run; the agent made 5 or 6 and found neither. |
| [`02-evals-before-vibes`](02-evals-before-vibes) | [Evals before vibes](https://www.sayamjain.com/blog/evals-before-vibes) | Prompt v2 passed 22 or 23 of 24 cases against 16 to 18, and cut false positives from 6 to 8 down to 1. |
| [`03-rag-is-search-first`](03-rag-is-search-first) | [RAG is a search problem first](https://www.sayamjain.com/blog/rag-is-a-search-problem-first) | Exact lookup completed 10 of 24 posts and normalised + fuzzy 18; a post with a missed entry was never right. |
| [`03b-unseen-terms`](03b-unseen-terms) | [I tested my RAG retriever on terms it hadn't seen](https://www.sayamjain.com/blog/rag-on-words-it-never-saw) | Normalised + fuzzy found 34 of 39 unseen term mentions, but given a wrong sense, the model used it all 33 times. |
| [`03c-sense-prompt`](03c-sense-prompt) | Follow up to 03b, answered on dev.to ([prompts](https://dev.to/sayam_jain/comment/3ldka), [tokens](https://dev.to/sayam_jain/comment/3ldkc)) | With normalised + fuzzy retrieval, a prompt that may skip a wrong sense entry avoided 18 of 18 wrong swaps and lost none of 35 real ones; four word lookups added 81 prompt tokens over 36 posts. |
| [`04-injection-is-permissions`](04-injection-is-permissions) | [Prompt injection is a permissions problem](https://www.sayamjain.com/blog/prompt-injection-is-a-permissions-problem) | A prompt cut followed attacks from 16 to 19 of 20 down to 5 to 8; with permissions in code, none reached the chat. |
| [`05-null-beats-a-guess`](05-null-beats-a-guess) | [A missing date beats a guessed one](https://www.sayamjain.com/blog/a-missing-date-beats-a-guessed-one) | A required date was invented for 26 or 27 of 28 promises with none; allowing null left 1 to 3. |
| [`05b-strict-schema`](05b-strict-schema) | [Your structured outputs are lying to you (84 of 84 times)](https://www.sayamjain.com/blog/strict-json-mode-still-invents-dates) | In strict mode, a nullable type cut invented due dates from 84 of 84 to 18; telling the model when to return null cut them to 7. |
